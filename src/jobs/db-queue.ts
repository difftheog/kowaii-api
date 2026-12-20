import { IN_FLIGHT_JOB_STATUSES } from '../domain/types';
import type { Repository } from '../repositories/types';
import type { JobQueue, QueueCounts } from './queue';

/**
 * Queue backed by the ProcessingJob table (no Redis). `JobScheduler` already
 * writes the job row with status `queued`, so "enqueue" has nothing left to do:
 * a runner (`npm run worker:once`, normally on GitHub Actions) claims rows with
 * `Repository.claimNextJob`.
 */
export class DbJobQueue implements JobQueue {
  readonly driver = 'db' as const;

  constructor(private readonly repository: Repository) {}

  async enqueue(): Promise<void> {
    // The durable job row is the queue entry.
  }

  async isPending(jobId: string): Promise<boolean> {
    const job = await this.repository.findJobById(jobId);
    return job !== null && IN_FLIGHT_JOB_STATUSES.includes(job.status);
  }

  async getCounts(): Promise<QueueCounts> {
    const counts = await this.repository.countJobsByStatus();
    const active = IN_FLIGHT_JOB_STATUSES.filter((status) => status !== 'queued').reduce(
      (sum, status) => sum + counts[status],
      0,
    );
    return { waiting: counts.queued, active, completed: counts.completed, failed: counts.failed };
  }

  async close(): Promise<void> {}
}
