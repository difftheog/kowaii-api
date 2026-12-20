import type { FastifyInstance } from 'fastify';
import type { DiscoveryScanner } from '../discovery/scanner';
import type { HealthService } from './health-service';
import type { JobScheduler } from '../../jobs/scheduler';
import type { Repository } from '../../repositories/types';
import type { JobContext } from '../../domain/types';
import type { AniListLinker } from '../discovery/anilist';
import type { WorkerDispatcher } from '../../jobs/worker-dispatch';
import {
  adminJobsQuerySchema,
  episodeIdParamsSchema,
  parseOrThrow,
  seasonIdParamsSchema,
  seasonLinkBodySchema,
} from '../../plugins/validation';

export interface AdminRouteDependencies {
  scanner: DiscoveryScanner;
  scheduler: JobScheduler;
  repository: Repository;
  health: HealthService;
  dispatcher: WorkerDispatcher;
  linker: AniListLinker;
}

function mapJob(item: JobContext) {
  const { job, episode, anime } = item;
  return {
    id: job.id,
    episodeId: job.episodeId,
    sourceAssetId: job.sourceAssetId,
    status: job.status,
    attempt: job.attempt,
    maxAttempts: job.maxAttempts,
    reason: job.reason,
    error: job.error,
    queuedAt: job.queuedAt,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt,
    logs: job.logs,
    episode: episode
      ? {
          id: episode.id,
          animeId: episode.animeId,
          animeTitle: anime?.title ?? null,
          episodeNumber: episode.episodeNumber,
          title: episode.title,
          status: episode.status,
        }
      : null,
  };
}

export function registerAdminRoutes(app: FastifyInstance, deps: AdminRouteDependencies): void {
  app.post('/scan', async () => {
    const scan = await deps.scanner.scan('manual');
    // New/changed videos only need conversion if the worker is awake.
    const worker = scan.queued + scan.recovered > 0 ? await deps.dispatcher.wake('scan') : null;
    return { success: true, scan, worker };
  });

  // Manually start the GitHub Actions worker (conversion happens there, not on Vercel).
  app.post('/worker/wake', async () => {
    const worker = await deps.dispatcher.wake('manual');
    return { success: worker.dispatched, worker };
  });

  // Seasons that still lack an AniList/MAL id (needed for /s-1 and /s-2 embed URLs).
  app.get('/seasons/unlinked', async () => {
    const items = await deps.repository.listSeasonsMissingExternalIds();
    return {
      success: true,
      seasons: items.map(({ season, anime }) => ({
        seasonId: season.id,
        animeId: anime.id,
        animeTitle: anime.title,
        seasonNumber: season.number,
        anilistId: season.anilistId,
        malId: season.malId,
      })),
    };
  });

  app.post('/seasons/:seasonId/link', async (request) => {
    const { seasonId } = parseOrThrow(seasonIdParamsSchema, request.params);
    const body = parseOrThrow(seasonLinkBodySchema, request.body);
    const season = await deps.repository.setSeasonExternalIds(seasonId, {
      ...(body.anilistId !== undefined ? { anilistId: body.anilistId } : {}),
      ...(body.malId !== undefined ? { malId: body.malId } : {}),
    });
    return {
      success: true,
      season: { seasonId: season.id, anilistId: season.anilistId, malId: season.malId },
      embed: {
        anilist: season.anilistId !== null ? `/s-1/${season.anilistId}/1/sub` : null,
        mal: season.malId !== null ? `/s-2/${season.malId}/1/sub` : null,
      },
    };
  });

  // Best-effort exact-title matching against AniList for season 1 of each anime.
  app.post('/seasons/autolink', async () => {
    const result = await deps.linker.linkMissing();
    return { success: true, ...result };
  });

  app.post('/episodes/:episodeId/reprocess', async (request, reply) => {
    const { episodeId } = parseOrThrow(episodeIdParamsSchema, request.params);
    const result = await deps.scheduler.reprocessEpisode(episodeId);
    const worker = await deps.dispatcher.wake('reprocess');
    reply.code(202);
    return {
      success: true,
      episodeId,
      worker,
      job: {
        id: result.job.id,
        status: 'queued',
        attempt: result.job.attempt,
        maxAttempts: result.job.maxAttempts,
        reason: result.job.reason,
      },
      episode: { id: result.episode.id, status: result.episode.status },
    };
  });

  app.get('/jobs', async (request) => {
    const query = parseOrThrow(adminJobsQuerySchema, request.query);
    const result = await deps.repository.listJobs({
      ...(query.status ? { status: query.status } : {}),
      ...(query.episodeId ? { episodeId: query.episodeId } : {}),
      limit: query.limit,
      offset: query.offset,
    });
    return {
      success: true,
      jobs: result.items.map(mapJob),
      pagination: {
        total: result.total,
        limit: query.limit,
        offset: query.offset,
        hasMore: query.offset + result.items.length < result.total,
      },
    };
  });

  app.get('/health', async (_request, reply) => {
    const health = await deps.health.check();
    reply.code(health.status === 'ok' ? 200 : 503);
    return { success: health.status === 'ok', health };
  });
}