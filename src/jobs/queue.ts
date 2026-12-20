export type QueueCounts = Record<string, number>;

export interface JobQueue {
  readonly driver: 'db' | 'bullmq' | 'inline';
  enqueue(jobId: string, episodeId: string): Promise<void>;
  isPending(jobId: string): Promise<boolean>;
  getCounts(): Promise<QueueCounts>;
  close(): Promise<void>;
}

export type JobHandler = (jobId: string, episodeId: string, attempt: number) => Promise<void>;
