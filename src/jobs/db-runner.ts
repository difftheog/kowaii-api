import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import type { AppConfig } from '../config/env';
import type { Repository } from '../repositories/types';
import { errorMessage } from '../utils/errors';
import type { EpisodeProcessor } from './processor';

export interface RunnerSummary {
  runnerId: string;
  recovered: { requeued: number; failed: number };
  processed: number;
  succeeded: number;
  retried: number;
  failed: number;
  stoppedBecause: 'queue-empty' | 'time-budget' | 'job-limit';
}

export interface RunnerOptions {
  /** Stop claiming new jobs after this many ms (a running job is never interrupted). */
  maxMs?: number;
  maxJobs?: number;
  heartbeatMs?: number;
  runnerId?: string;
  now?: () => Date;
}

/**
 * Drains the database queue one job at a time. Designed for short-lived hosts
 * (GitHub Actions, your own PC): it exits when the queue is empty or the time
 * budget is spent. If it dies mid-job the heartbeat goes stale and the next run
 * recovers the job (see Repository.recoverStaleJobs).
 */
export class DbJobRunner {
  constructor(
    private readonly repository: Repository,
    private readonly processor: EpisodeProcessor,
    private readonly config: AppConfig,
    private readonly logger: Logger,
  ) {}

  async run(options: RunnerOptions = {}): Promise<RunnerSummary> {
    const now = options.now ?? (() => new Date());
    const runnerId = options.runnerId ?? `runner-${randomUUID().slice(0, 8)}`;
    const maxMs = options.maxMs ?? this.config.workerMaxMs;
    const maxJobs = options.maxJobs ?? Number.POSITIVE_INFINITY;
    const heartbeatMs = options.heartbeatMs ?? 60_000;
    const startedAt = Date.now();
    const log = this.logger.child({ component: 'db-runner', runnerId });

    const recovered = await this.repository.recoverStaleJobs(
      new Date(now().getTime() - this.config.workerStaleMs),
      now(),
    );
    if (recovered.requeued || recovered.failed) log.warn(recovered, 'Recovered jobs from a runner that stopped');

    const summary: RunnerSummary = {
      runnerId,
      recovered,
      processed: 0,
      succeeded: 0,
      retried: 0,
      failed: 0,
      stoppedBecause: 'queue-empty',
    };

    for (;;) {
      if (summary.processed >= maxJobs) {
        summary.stoppedBecause = 'job-limit';
        break;
      }
      if (Date.now() - startedAt >= maxMs) {
        summary.stoppedBecause = 'time-budget';
        break;
      }
      const job = await this.repository.claimNextJob(runnerId, now());
      if (!job) break;
      summary.processed += 1;
      const attempt = job.attempt + 1;
      const timer = setInterval(() => {
        void this.repository.heartbeatJob(job.id, runnerId, now()).catch(() => undefined);
      }, heartbeatMs);
      timer.unref?.();
      try {
        log.info({ jobId: job.id, episodeId: job.episodeId, attempt }, 'Job claimed');
        // Persist the attempt up front so a crash can never leave an unbounded retry loop.
        await this.repository.updateJob(job.id, { attempt });
        await this.processor.run(job.id, job.episodeId, attempt);
        summary.succeeded += 1;
      } catch (error) {
        const maxAttempts = Math.max(job.maxAttempts, attempt);
        if (attempt < maxAttempts) {
          const delay = this.config.jobBackoffMs * 2 ** (attempt - 1);
          await this.repository.requeueJob(job.id, new Date(now().getTime() + delay));
          await this.repository.updateEpisode(job.episodeId, { status: 'queued' }).catch(() => undefined);
          summary.retried += 1;
          log.warn({ jobId: job.id, attempt, maxAttempts, retryInMs: delay, error: errorMessage(error) }, 'Job failed, will retry');
        } else {
          summary.failed += 1;
          // The processor normally records this itself; make sure it is never left "in flight".
          await this.repository
            .updateJob(job.id, { status: 'failed', error: errorMessage(error), finishedAt: now() })
            .catch(() => undefined);
          await this.repository
            .updateEpisode(job.episodeId, { status: 'failed', processingError: errorMessage(error) })
            .catch(() => undefined);
          log.error({ jobId: job.id, attempt, error: errorMessage(error) }, 'Job failed permanently');
        }
      } finally {
        clearInterval(timer);
      }
    }
    log.info(summary, 'Runner finished');
    return summary;
  }
}
