import { PrismaClient } from '@prisma/client';
import { Worker } from 'bullmq';
import { loadConfig } from './config/env';
import { createLogger } from './config/logger';
import { EpisodeProcessor } from './jobs/processor';
import { PROCESS_EPISODE_JOB, parseRedisConnection, type ProcessEpisodeJobData } from './jobs/bullmq-queue';
import { createStorage } from './modules/storage/factory';
import { PrismaRepository } from './repositories/prisma-repository';
import { errorMessage } from './utils/errors';

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  if (config.queueDriver !== 'bullmq' || !config.redisUrl) {
    throw new Error('Worker requires QUEUE_DRIVER=bullmq and REDIS_URL');
  }
  const logger = createLogger(config).child({ component: 'worker' });
  const prisma = new PrismaClient({ datasourceUrl: config.databaseUrl ?? undefined });
  const repository = new PrismaRepository(prisma);
  const storage = createStorage(config, logger);
  const processor = new EpisodeProcessor(repository, storage, config, logger);

  const worker = new Worker<ProcessEpisodeJobData>(
    config.processingQueueName,
    async (job) => {
      if (job.name !== PROCESS_EPISODE_JOB) throw new Error(`Unexpected job name: ${job.name}`);
      await processor.run(job.data.jobId, job.data.episodeId, job.attemptsMade + 1);
    },
    {
      connection: parseRedisConnection(config.redisUrl),
      concurrency: config.ffmpegConcurrency,
      lockDuration: 5 * 60 * 1000,
      stalledInterval: 60 * 1000,
      maxStalledCount: 1,
    },
  );

  worker.on('completed', (job) => {
    logger.info({ jobId: job.id, episodeId: job.data.episodeId }, 'Queue job completed');
  });
  worker.on('failed', (job, error) => {
    logger.error(
      {
        jobId: job?.id,
        episodeId: job?.data.episodeId,
        attemptsMade: job?.attemptsMade,
        attempts: job?.opts.attempts,
        error: errorMessage(error),
      },
      'Queue job attempt failed',
    );
  });
  worker.on('stalled', (jobId) => {
    logger.warn({ jobId }, 'Queue job stalled; BullMQ will recover it');
  });
  worker.on('error', (error) => {
    logger.error({ error: errorMessage(error) }, 'BullMQ worker error');
  });

  logger.info(
    {
      queue: config.processingQueueName,
      concurrency: config.ffmpegConcurrency,
      maxAttempts: config.jobAttempts,
      storageDriver: config.storageDriver,
    },
    'Kowaii processing worker started',
  );

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Shutting down worker (waiting for active jobs)');
    try {
      await worker.close();
      await repository.close();
      process.exit(0);
    } catch (error) {
      logger.error({ error: errorMessage(error) }, 'Error during worker shutdown');
      process.exit(1);
    }
  };
  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((error) => {
  process.stderr.write(`Failed to start Kowaii worker: ${errorMessage(error)}\n`);
  process.exit(1);
});
