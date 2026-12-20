import type { Logger } from 'pino';
import type { AppConfig } from '../config/env';
import type { JobLogEntry, JobLogLevel, ProcessingJob, TransitionalStatus } from '../domain/types';
import { errorMessage } from '../utils/errors';
import type { Repository } from '../repositories/types';
import type { ObjectStorage } from '../modules/storage/types';
import { MediaPipeline, type PipelineHooks, type PipelineResult } from '../modules/transcoding/pipeline';

const MAX_JOB_LOGS = 200;
const MAX_ERROR_LENGTH = 2000;

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 3)}...` : value;
}

/**
 * Executes one processing attempt and keeps ProcessingJob/Episode/SourceAsset
 * status and logs in sync. Errors are rethrown so BullMQ can retry.
 */
export class EpisodeProcessor {
  private readonly pipeline: MediaPipeline;

  constructor(
    private readonly repository: Repository,
    private readonly storage: ObjectStorage,
    private readonly config: AppConfig,
    private readonly logger: Logger,
    pipeline?: MediaPipeline,
  ) {
    this.pipeline = pipeline ?? new MediaPipeline(config, storage);
  }

  getPipeline(): MediaPipeline {
    return this.pipeline;
  }

  async run(jobId: string, episodeId: string, attempt: number): Promise<void> {
    const job = await this.repository.findJobById(jobId);
    if (!job) throw new Error(`Processing job not found: ${jobId}`);
    const context = await this.repository.getEpisodeContext(episodeId);
    if (!context) throw new Error(`Episode not found: ${episodeId}`);
    if (!context.sourceAsset) throw new Error(`Episode ${episodeId} has no linked source asset`);

    const logs: JobLogEntry[] = [...job.logs];
    const maxAttempts = Math.max(job.maxAttempts, attempt);
    const jobLogger = this.logger.child({ jobId, episodeId, attempt });

    const appendLog = async (
      level: JobLogLevel,
      message: string,
      details?: Record<string, unknown>,
    ): Promise<void> => {
      const entry: JobLogEntry = {
        at: new Date().toISOString(),
        level,
        message,
        ...(details ? { details } : {}),
      };
      logs.push(entry);
      if (logs.length > MAX_JOB_LOGS) logs.splice(0, logs.length - MAX_JOB_LOGS);
      jobLogger[level]({ details }, message);
      await this.repository.updateJob(jobId, { logs: [...logs] }).catch(() => undefined);
    };

    const setStatus = async (status: TransitionalStatus, message: string): Promise<void> => {
      await appendLog('info', message);
      await this.repository.updateJob(jobId, {
        status,
        logs: [...logs],
        startedAt: job.startedAt ?? new Date(),
        finishedAt: null,
        error: null,
      });
      await this.repository.updateEpisode(episodeId, {
        status,
        ...(status === 'downloading' ? { processingError: null, reviewReason: null, completedAt: null } : {}),
      });
      await this.repository.updateSource(context.sourceAsset!.id, { status }).catch(() => undefined);
    };

    const hooks: PipelineHooks = {
      onStatus: setStatus,
      onLog: appendLog,
    };

    try {
      jobLogger.info({ sourceKey: context.sourceAsset.objectKey }, 'Processing attempt started');
      await this.repository.updateJob(jobId, {
        attempt,
        status: 'downloading',
        startedAt: job.startedAt ?? new Date(),
        finishedAt: null,
        error: null,
        logs: [...logs],
      });
      await this.repository.updateEpisode(episodeId, {
        status: 'downloading',
        processingError: null,
        reviewReason: null,
        completedAt: null,
      });
      await this.repository.updateSource(context.sourceAsset.id, { status: 'downloading' }).catch(() => undefined);

      const result: PipelineResult = await this.pipeline.run({
        jobId,
        episodeId,
        animeId: context.anime.id,
        source: context.sourceAsset,
        hooks,
      });

      await appendLog('info', 'Processing completed');
      await this.repository.updateJob(jobId, {
        status: 'completed',
        attempt,
        logs: [...logs],
        finishedAt: new Date(),
        error: null,
      });
      await this.repository.updateEpisode(episodeId, {
        status: 'completed',
        hlsMasterKey: result.hlsMasterKey,
        hlsPrefix: result.hlsPrefix,
        durationSeconds: result.durationSeconds,
        width: result.width,
        height: result.height,
        qualities: result.qualities,
        audioTracks: result.audioTracks,
        subtitleTracks: result.subtitleTracks,
        unsupportedSubtitles: result.unsupportedSubtitles,
        posterKey: result.posterKey,
        storyboardKey: result.storyboardKey,
        processingError: null,
        reviewReason: null,
        completedAt: new Date(),
      });
      await this.repository
        .updateSource(context.sourceAsset.id, { status: 'completed', reviewReason: null })
        .catch(() => undefined);
      jobLogger.info({ qualities: result.qualities.map((item) => item.quality) }, 'Episode processing completed');
    } catch (error) {
      const message = truncate(errorMessage(error), MAX_ERROR_LENGTH);
      const finalAttempt = attempt >= maxAttempts;
      await appendLog('error', `Processing attempt ${attempt}/${maxAttempts} failed: ${message}`);
      await this.repository
        .updateJob(jobId, {
          status: 'failed',
          attempt,
          error: message,
          logs: [...logs],
          finishedAt: finalAttempt ? new Date() : null,
        })
        .catch(() => undefined);
      await this.repository
        .updateEpisode(episodeId, {
          status: 'failed',
          processingError: message,
          completedAt: null,
        })
        .catch(() => undefined);
      await this.repository
        .updateSource(context.sourceAsset!.id, { status: 'failed' })
        .catch(() => undefined);
      if (finalAttempt) {
        try {
          await this.pipeline.cleanup(jobId);
        } catch (cleanupError) {
          jobLogger.warn({ error: errorMessage(cleanupError) }, 'Failed to clean job workspace after final failure');
        }
      }
      jobLogger.error({ error: message, finalAttempt }, 'Processing attempt failed');
      throw error;
    }
  }
}
