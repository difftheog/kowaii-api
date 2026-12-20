import { PrismaClient } from '@prisma/client';
import type { Logger } from 'pino';
import type { AppConfig } from './config/env';
import { createLogger } from './config/logger';
import { EpisodeProcessor } from './jobs/processor';
import { DbJobQueue } from './jobs/db-queue';
import { DbJobRunner } from './jobs/db-runner';
import { createWorkerDispatcher, type WorkerDispatcher } from './jobs/worker-dispatch';
import { InlineJobQueue } from './jobs/inline-queue';
import type { JobQueue } from './jobs/queue';
import { JobScheduler } from './jobs/scheduler';
import { HealthService } from './modules/admin/health-service';
import { AniListLinker } from './modules/discovery/anilist';
import { DiscoveryScanner } from './modules/discovery/scanner';
import { PlaybackService } from './modules/playback/playback-service';
import { createStorage } from './modules/storage/factory';
import { LocalObjectStorage } from './modules/storage/local-storage';
import type { ObjectStorage } from './modules/storage/types';
import { PrismaRepository } from './repositories/prisma-repository';
import type { Repository } from './repositories/types';

export interface Runtime {
  config: AppConfig;
  logger: Logger;
  repository: Repository;
  storage: ObjectStorage;
  queue: JobQueue;
  processor: EpisodeProcessor;
  scheduler: JobScheduler;
  scanner: DiscoveryScanner;
  playback: PlaybackService;
  health: HealthService;
  dispatcher: WorkerDispatcher;
  linker: AniListLinker;
  runner: DbJobRunner;
  localCdn: LocalObjectStorage | null;
  close(): Promise<void>;
}

/**
 * Production composition root: PostgreSQL (Prisma), R2 (or local dev storage),
 * the job queue (database by default, BullMQ or inline optionally) and the media processor.
 */
export function createRuntime(config: AppConfig, options: { logger?: Logger } = {}): Runtime {
  const logger = options.logger ?? createLogger(config);
  const prisma = new PrismaClient({
    datasourceUrl: config.databaseUrl ?? undefined,
    log: [{ emit: 'event', level: 'error' }, { emit: 'event', level: 'warn' }],
  });
  prisma.$on('error', (event) => logger.error({ target: 'prisma', message: event.message }, 'Prisma error'));
  prisma.$on('warn', (event) => logger.warn({ target: 'prisma', message: event.message }, 'Prisma warning'));

  const repository: Repository = new PrismaRepository(prisma);
  const storage = createStorage(config, logger);
  const processor = new EpisodeProcessor(repository, storage, config, logger);
  const handler = (jobId: string, episodeId: string, attempt: number) => processor.run(jobId, episodeId, attempt);
  let queue: JobQueue;
  if (config.queueDriver === 'inline') {
    queue = new InlineJobQueue(handler, {
      concurrency: config.ffmpegConcurrency,
      maxAttempts: config.jobAttempts,
      backoffMs: config.jobBackoffMs,
    });
  } else if (config.queueDriver === 'bullmq') {
    // Loaded lazily so serverless cold starts never pay for BullMQ/ioredis.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { BullMqJobQueue } = require('./jobs/bullmq-queue') as typeof import('./jobs/bullmq-queue');
    queue = new BullMqJobQueue({
      redisUrl: config.redisUrl!,
      queueName: config.processingQueueName,
      maxAttempts: config.jobAttempts,
      backoffMs: config.jobBackoffMs,
    });
  } else {
    queue = new DbJobQueue(repository);
  }
  const scheduler = new JobScheduler(repository, queue, config, logger);
  const scanner = new DiscoveryScanner(repository, storage, scheduler, config, logger);
  const playback = new PlaybackService(repository, config);
  const health = new HealthService(repository, storage, queue, scanner, config);
  const dispatcher = createWorkerDispatcher(config, logger);
  const linker = new AniListLinker(repository, logger);
  const runner = new DbJobRunner(repository, processor, config, logger);

  return {
    config,
    logger,
    repository,
    storage,
    queue,
    processor,
    scheduler,
    scanner,
    playback,
    health,
    dispatcher,
    linker,
    runner,
    localCdn: storage instanceof LocalObjectStorage ? storage : null,
    async close(): Promise<void> {
      await scanner.stopAndDrain().catch((error) => logger.warn({ error }, 'Error draining scanner'));
      await queue.close().catch((error) => logger.warn({ error }, 'Error closing queue'));
      await repository.close().catch((error) => logger.warn({ error }, 'Error closing repository'));
    },
  };
}
