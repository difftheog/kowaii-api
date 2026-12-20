import { sleep } from '../modules/storage/types';
import type { JobHandler, JobQueue, QueueCounts } from './queue';

interface InlineJob {
  jobId: string;
  episodeId: string;
  state: 'waiting' | 'running' | 'completed' | 'failed';
  attempts: number;
}

export interface InlineQueueOptions {
  concurrency?: number;
  maxAttempts?: number;
  backoffMs?: number;
}

/**
 * Process-local queue used for tests, local development and the CLI helper
 * scripts. It honours the same retry/backoff/concurrency contract as BullMQ
 * but does not survive a process restart. Production requires BullMQ.
 */
export class InlineJobQueue implements JobQueue {
  readonly driver = 'inline' as const;
  private readonly jobs = new Map<string, InlineJob>();
  private readonly waiting: InlineJob[] = [];
  private readonly idleWaiters: Array<() => void> = [];
  private readonly concurrency: number;
  private readonly maxAttempts: number;
  private readonly backoffMs: number;
  private active = 0;

  constructor(
    private readonly handler: JobHandler,
    options: InlineQueueOptions = {},
  ) {
    this.concurrency = Math.max(1, options.concurrency ?? 1);
    this.maxAttempts = Math.max(1, options.maxAttempts ?? 1);
    this.backoffMs = Math.max(0, options.backoffMs ?? 0);
  }

  async enqueue(jobId: string, episodeId: string): Promise<void> {
    const existing = this.jobs.get(jobId);
    if (existing && (existing.state === 'waiting' || existing.state === 'running')) return;
    if (existing) {
      // A completed/failed job id is never re-run implicitly; callers create a new job record.
      return;
    }
    const entry: InlineJob = { jobId, episodeId, state: 'waiting', attempts: 0 };
    this.jobs.set(jobId, entry);
    this.waiting.push(entry);
    queueMicrotask(() => this.pump());
  }

  async isPending(jobId: string): Promise<boolean> {
    const entry = this.jobs.get(jobId);
    return entry !== undefined && (entry.state === 'waiting' || entry.state === 'running');
  }

  async getCounts(): Promise<QueueCounts> {
    const counts: QueueCounts = { waiting: 0, active: 0, completed: 0, failed: 0 };
    for (const job of this.jobs.values()) {
      if (job.state === 'waiting') counts.waiting = (counts.waiting ?? 0) + 1;
      else if (job.state === 'running') counts.active = (counts.active ?? 0) + 1;
      else if (job.state === 'completed') counts.completed = (counts.completed ?? 0) + 1;
      else counts.failed = (counts.failed ?? 0) + 1;
    }
    return counts;
  }

  async close(): Promise<void> {
    await this.waitForIdle();
  }

  waitForIdle(): Promise<void> {
    if (this.active === 0 && this.waiting.length === 0) return Promise.resolve();
    return new Promise((resolve) => this.idleWaiters.push(resolve));
  }

  private pump(): void {
    while (this.active < this.concurrency && this.waiting.length > 0) {
      const entry = this.waiting.shift();
      if (!entry) break;
      entry.state = 'running';
      this.active += 1;
      void this.execute(entry).finally(() => {
        this.active -= 1;
        this.pump();
        this.resolveIdleIfNeeded();
      });
    }
    this.resolveIdleIfNeeded();
  }

  private resolveIdleIfNeeded(): void {
    if (this.active !== 0 || this.waiting.length !== 0) return;
    const waiters = this.idleWaiters.splice(0, this.idleWaiters.length);
    for (const resolve of waiters) resolve();
  }

  private async execute(entry: InlineJob): Promise<void> {
    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      entry.attempts = attempt;
      try {
        await this.handler(entry.jobId, entry.episodeId, attempt);
        entry.state = 'completed';
        return;
      } catch {
        if (attempt >= this.maxAttempts) {
          entry.state = 'failed';
          return;
        }
        const delay = this.backoffMs * 2 ** (attempt - 1);
        if (delay > 0) await sleep(delay);
      }
    }
  }
}
