import { Queue, type ConnectionOptions, type JobsOptions } from 'bullmq';
import type { JobQueue, QueueCounts } from './queue';

export interface BullQueueConfig {
  redisUrl: string;
  queueName: string;
  maxAttempts: number;
  backoffMs: number;
}

export const PROCESS_EPISODE_JOB = 'process-episode';

export interface ProcessEpisodeJobData {
  jobId: string;
  episodeId: string;
}

export function parseRedisConnection(redisUrl: string): ConnectionOptions {
  const parsed = new URL(redisUrl);
  if (parsed.protocol !== 'redis:' && parsed.protocol !== 'rediss:') {
    throw new Error('REDIS_URL must use redis:// or rediss://');
  }
  const dbText = parsed.pathname.replace(/^\//, '');
  const db = dbText ? Number(dbText) : 0;
  if (!Number.isInteger(db) || db < 0) throw new Error('REDIS_URL contains an invalid database index');
  const connection: ConnectionOptions = {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    db,
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    ...(parsed.protocol === 'rediss:' ? { tls: {} } : {}),
  };
  return connection;
}

export function defaultJobOptions(config: Pick<BullQueueConfig, 'maxAttempts' | 'backoffMs'>): JobsOptions {
  return {
    attempts: config.maxAttempts,
    backoff: { type: 'exponential', delay: config.backoffMs },
    removeOnComplete: { age: 7 * 24 * 3600, count: 1000 },
    removeOnFail: { age: 30 * 24 * 3600, count: 5000 },
  };
}

export class BullMqJobQueue implements JobQueue {
  readonly driver = 'bullmq' as const;
  readonly queue: Queue<ProcessEpisodeJobData>;

  constructor(private readonly config: BullQueueConfig) {
    this.queue = new Queue<ProcessEpisodeJobData>(config.queueName, {
      connection: parseRedisConnection(config.redisUrl),
      defaultJobOptions: defaultJobOptions(config),
    });
  }

  async enqueue(jobId: string, episodeId: string): Promise<void> {
    await this.queue.add(PROCESS_EPISODE_JOB, { jobId, episodeId }, { jobId });
  }

  async isPending(jobId: string): Promise<boolean> {
    const job = await this.queue.getJob(jobId);
    if (!job) return false;
    const state = await job.getState();
    return ['waiting', 'active', 'delayed', 'prioritized', 'paused', 'waiting-children'].includes(state);
  }

  async getCounts(): Promise<QueueCounts> {
    const counts = await this.queue.getJobCounts('waiting', 'active', 'delayed', 'completed', 'failed', 'paused');
    return counts as QueueCounts;
  }

  async close(): Promise<void> {
    await this.queue.close();
  }
}
