import type { Logger } from 'pino';
import type { AppConfig } from '../config/env';
import type { Episode, ProcessingJob } from '../domain/types';
import { ConflictError, NotFoundError, ServiceUnavailableError, errorMessage } from '../utils/errors';
import { newJobId } from '../utils/ids';
import type { Repository } from '../repositories/types';
import type { JobQueue } from './queue';

/**
 * Creates durable job rows and enqueues them. Guards against duplicate active
 * jobs and recovers DB jobs whose queue entry disappeared (e.g. Redis flush).
 */
export class JobScheduler {
  constructor(
    private readonly repository: Repository,
    private readonly queue: JobQueue,
    private readonly config: AppConfig,
    private readonly logger: Logger,
  ) {}

  async scheduleEpisode(episode: Episode, reason: string): Promise<ProcessingJob> {
    const activeJob = await this.repository.findActiveJobByEpisode(episode.id);
    if (activeJob) {
      if (await this.queue.isPending(activeJob.id)) {
        this.logger.debug({ episodeId: episode.id, jobId: activeJob.id }, 'Episode already has an active job');
        return activeJob;
      }
      await this.repository
        .updateJob(activeJob.id, {
          status: 'failed',
          error: 'Queue entry was lost before completion; superseded by a new job',
          finishedAt: new Date(),
        })
        .catch(() => undefined);
    }
    return this.createAndEnqueue(episode, reason);
  }

  async reprocessEpisode(episodeId: string): Promise<{ job: ProcessingJob; episode: Episode }> {
    const context = await this.repository.getEpisodeContext(episodeId);
    if (!context) throw new NotFoundError('EPISODE_NOT_FOUND', 'Episode not found');
    if (!context.episode.sourceAssetId) {
      throw new ConflictError('EPISODE_HAS_NO_SOURCE', 'Episode has no linked original video and cannot be reprocessed');
    }
    const activeJob = await this.repository.findActiveJobByEpisode(episodeId);
    if (activeJob) {
      if (await this.queue.isPending(activeJob.id)) {
        throw new ConflictError('ALREADY_PROCESSING', 'Episode already has an active processing job', {
          jobId: activeJob.id,
        });
      }
      await this.repository.updateJob(activeJob.id, {
        status: 'failed',
        error: 'Queue entry was lost before completion; superseded by manual reprocess',
        finishedAt: new Date(),
      });
    }
    const job = await this.createAndEnqueue(context.episode, 'manual_reprocess');
    const updated = await this.repository.findEpisodeById(episodeId);
    return { job, episode: updated ?? context.episode };
  }

  private async createAndEnqueue(episode: Episode, reason: string): Promise<ProcessingJob> {
    const job = await this.repository.createJob({
      id: newJobId(),
      episodeId: episode.id,
      sourceAssetId: episode.sourceAssetId,
      maxAttempts: this.config.jobAttempts,
      reason,
    });
    await this.repository.updateEpisode(episode.id, {
      status: 'queued',
      processingError: null,
      reviewReason: null,
      completedAt: null,
    });
    if (episode.sourceAssetId) {
      await this.repository
        .updateSource(episode.sourceAssetId, { status: 'queued', reviewReason: null })
        .catch(() => undefined);
    }
    try {
      await this.queue.enqueue(job.id, episode.id);
    } catch (error) {
      const message = `Could not enqueue processing job: ${errorMessage(error)}`;
      await this.repository
        .updateJob(job.id, { status: 'failed', error: message, finishedAt: new Date() })
        .catch(() => undefined);
      await this.repository
        .updateEpisode(episode.id, { status: 'failed', processingError: message })
        .catch(() => undefined);
      if (episode.sourceAssetId) {
        await this.repository.updateSource(episode.sourceAssetId, { status: 'failed' }).catch(() => undefined);
      }
      this.logger.error({ episodeId: episode.id, jobId: job.id, error: message }, 'Failed to enqueue job');
      throw new ServiceUnavailableError('QUEUE_UNAVAILABLE', 'Processing queue is temporarily unavailable');
    }
    this.logger.info({ episodeId: episode.id, jobId: job.id, reason }, 'Processing job queued');
    return job;
  }
}
