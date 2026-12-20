import {
  Prisma,
  PrismaClient,
  ProcessingStatus as DbStatus,
  type Anime as DbAnime,
  type Episode as DbEpisode,
  type ProcessingJob as DbJob,
  type Season as DbSeason,
  type SourceAsset as DbSourceAsset,
} from '@prisma/client';
import {
  IN_FLIGHT_JOB_STATUSES,
  PROCESSING_STATUSES,
  type Anime,
  type AnimeSummary,
  type AudioTrack,
  type Episode,
  type EpisodeContext,
  type EpisodeUpdate,
  type JobContext,
  type JobLogEntry,
  type JobUpdate,
  type ParsedEpisodeMetadata,
  type ProcessingJob,
  type ProcessingStatus,
  type Rendition,
  type Season,
  type SourceAsset,
  type SourceUpdate,
  type SubtitleTrack,
  type UnsupportedSubtitle,
} from '../domain/types';
import { ConflictError, NotFoundError } from '../utils/errors';
import type {
  CreateAnimeInput,
  CreateEpisodeInput,
  CreateJobInput,
  CreateSeasonInput,
  CreateSourceInput,
  JobFilter,
  ExternalIdProvider,
  Repository,
  SearchResult,
  SeasonExternalIds,
} from './types';

function toStatus(status: ProcessingStatus): DbStatus {
  return status.toUpperCase() as DbStatus;
}

function fromStatus(status: DbStatus): ProcessingStatus {
  return status.toLowerCase() as ProcessingStatus;
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

function mapAnime(row: DbAnime): Anime {
  return { id: row.id, title: row.title, slug: row.slug, createdAt: row.createdAt, updatedAt: row.updatedAt };
}

function mapSeason(row: DbSeason): Season {
  return {
    id: row.id,
    animeId: row.animeId,
    number: row.number,
    anilistId: row.anilistId,
    malId: row.malId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapEpisode(row: DbEpisode): Episode {
  return {
    id: row.id,
    animeId: row.animeId,
    seasonId: row.seasonId,
    episodeNumber: row.episodeNumber,
    title: row.title,
    status: fromStatus(row.status),
    sourceAssetId: row.sourceAssetId,
    hlsMasterKey: row.hlsMasterKey,
    hlsPrefix: row.hlsPrefix,
    durationSeconds: row.durationSeconds,
    width: row.width,
    height: row.height,
    qualities: Array.isArray(row.qualities) ? (row.qualities as unknown as Rendition[]) : [],
    audioTracks: Array.isArray(row.audioTracks) ? (row.audioTracks as unknown as AudioTrack[]) : [],
    subtitleTracks: Array.isArray(row.subtitleTracks) ? (row.subtitleTracks as unknown as SubtitleTrack[]) : [],
    unsupportedSubtitles: Array.isArray(row.unsupportedSubtitles)
      ? (row.unsupportedSubtitles as unknown as UnsupportedSubtitle[])
      : [],
    posterKey: row.posterKey,
    storyboardKey: row.storyboardKey,
    processingError: row.processingError,
    reviewReason: row.reviewReason,
    completedAt: row.completedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapSource(row: DbSourceAsset): SourceAsset {
  return {
    id: row.id,
    objectKey: row.objectKey,
    etag: row.etag,
    size: Number(row.size),
    lastModified: row.lastModified,
    extension: row.extension,
    fingerprint: row.fingerprint,
    status: fromStatus(row.status),
    reviewReason: row.reviewReason,
    parsed: row.parsed && typeof row.parsed === 'object' ? (row.parsed as unknown as ParsedEpisodeMetadata) : null,
    lastSeenScanId: row.lastSeenScanId,
    missingAt: row.missingAt,
    firstSeenAt: row.firstSeenAt,
    lastSeenAt: row.lastSeenAt,
    updatedAt: row.updatedAt,
  };
}

function mapJob(row: DbJob): ProcessingJob {
  return {
    id: row.id,
    episodeId: row.episodeId,
    sourceAssetId: row.sourceAssetId,
    status: fromStatus(row.status),
    attempt: row.attempt,
    maxAttempts: row.maxAttempts,
    reason: row.reason,
    error: row.error,
    logs: Array.isArray(row.logs) ? (row.logs as unknown as JobLogEntry[]) : [],
    queuedAt: row.queuedAt,
    availableAt: row.availableAt,
    runnerId: row.runnerId,
    heartbeatAt: row.heartbeatAt,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    updatedAt: row.updatedAt,
  };
}

function jsonOrNull(value: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return value === null || value === undefined ? Prisma.DbNull : (value as Prisma.InputJsonValue);
}

function emptyStatusCounts(): Record<ProcessingStatus, number> {
  return Object.fromEntries(PROCESSING_STATUSES.map((status) => [status, 0])) as Record<ProcessingStatus, number>;
}

export class PrismaRepository implements Repository {
  constructor(private readonly prisma: PrismaClient) {}

  async healthCheck(): Promise<void> {
    await this.prisma.$queryRaw`SELECT 1`;
  }

  async close(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async searchAnime(query: string, limit: number, offset: number): Promise<SearchResult> {
    const trimmed = query.trim();
    const slugQuery = trimmed.toLowerCase().replace(/\s+/g, '-');
    const where: Prisma.AnimeWhereInput = trimmed
      ? {
          OR: [
            { title: { contains: trimmed, mode: 'insensitive' } },
            { slug: { contains: slugQuery, mode: 'insensitive' } },
          ],
        }
      : {};
    const [total, rows] = await Promise.all([
      this.prisma.anime.count({ where }),
      this.prisma.anime.findMany({
        where,
        orderBy: { title: 'asc' },
        skip: offset,
        take: limit,
        include: {
          _count: { select: { seasons: true, episodes: true } },
          episodes: {
            where: { status: DbStatus.COMPLETED, hlsMasterKey: { not: null } },
            select: { id: true },
          },
        },
      }),
    ]);
    return {
      total,
      items: rows.map((row) => ({
        anime: mapAnime(row),
        seasonsCount: row._count.seasons,
        episodeCount: row._count.episodes,
        availableEpisodeCount: row.episodes.length,
      })),
    };
  }

  async findAnimeById(id: string): Promise<Anime | null> {
    const row = await this.prisma.anime.findUnique({ where: { id } });
    return row ? mapAnime(row) : null;
  }

  async findAnimeBySlug(slug: string): Promise<Anime | null> {
    const row = await this.prisma.anime.findUnique({ where: { slug } });
    return row ? mapAnime(row) : null;
  }

  async createAnimeIfAbsent(input: CreateAnimeInput): Promise<Anime> {
    const existing = await this.prisma.anime.findUnique({ where: { slug: input.slug } });
    if (existing) return mapAnime(existing);
    try {
      return mapAnime(await this.prisma.anime.create({ data: input }));
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const raced = await this.prisma.anime.findUnique({ where: { slug: input.slug } });
      if (!raced) throw error;
      return mapAnime(raced);
    }
  }

  async getAnimeSummary(animeId: string): Promise<AnimeSummary | null> {
    const row = await this.prisma.anime.findUnique({
      where: { id: animeId },
      include: { _count: { select: { seasons: true, episodes: true } } },
    });
    if (!row) return null;
    const availableEpisodeCount = await this.prisma.episode.count({
      where: { animeId, status: DbStatus.COMPLETED, hlsMasterKey: { not: null } },
    });
    return {
      anime: mapAnime(row),
      seasonsCount: row._count.seasons,
      episodeCount: row._count.episodes,
      availableEpisodeCount,
    };
  }

  async listSeasons(animeId: string): Promise<Season[]> {
    const rows = await this.prisma.season.findMany({ where: { animeId }, orderBy: { number: 'asc' } });
    return rows.map(mapSeason);
  }

  async createSeasonIfAbsent(input: CreateSeasonInput): Promise<Season> {
    const existing = await this.prisma.season.findUnique({
      where: { animeId_number: { animeId: input.animeId, number: input.number } },
    });
    if (existing) return mapSeason(existing);
    try {
      return mapSeason(await this.prisma.season.create({ data: input }));
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const raced = await this.prisma.season.findUnique({
        where: { animeId_number: { animeId: input.animeId, number: input.number } },
      });
      if (!raced) throw error;
      return mapSeason(raced);
    }
  }

  async findSeasonByExternalId(
    provider: ExternalIdProvider,
    externalId: number,
  ): Promise<{ season: Season; anime: Anime } | null> {
    const row = await this.prisma.season.findUnique({
      where: provider === 'anilist' ? { anilistId: externalId } : { malId: externalId },
      include: { anime: true },
    });
    return row ? { season: mapSeason(row), anime: mapAnime(row.anime) } : null;
  }

  async setSeasonExternalIds(seasonId: string, ids: SeasonExternalIds): Promise<Season> {
    try {
      const row = await this.prisma.season.update({
        where: { id: seasonId },
        data: {
          ...(ids.anilistId !== undefined ? { anilistId: ids.anilistId } : {}),
          ...(ids.malId !== undefined ? { malId: ids.malId } : {}),
        },
      });
      return mapSeason(row);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError('EXTERNAL_ID_IN_USE', 'That AniList/MyAnimeList id is already linked to another season');
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundError('SEASON_NOT_FOUND', 'Season not found');
      }
      throw error;
    }
  }

  async listSeasonsMissingExternalIds(): Promise<Array<{ season: Season; anime: Anime }>> {
    const rows = await this.prisma.season.findMany({
      where: { OR: [{ anilistId: null }, { malId: null }] },
      include: { anime: true },
      orderBy: [{ animeId: 'asc' }, { number: 'asc' }],
    });
    return rows.map((row) => ({ season: mapSeason(row), anime: mapAnime(row.anime) }));
  }

  async listCompletedEpisodes(animeId: string, seasonNumber?: number): Promise<Episode[]> {
    const rows = await this.prisma.episode.findMany({
      where: {
        animeId,
        status: DbStatus.COMPLETED,
        hlsMasterKey: { not: null },
        ...(seasonNumber !== undefined ? { season: { animeId, number: seasonNumber } } : {}),
      },
      orderBy: [{ season: { number: 'asc' } }, { episodeNumber: 'asc' }],
    });
    return rows.map(mapEpisode);
  }

  async findEpisodeById(id: string): Promise<Episode | null> {
    const row = await this.prisma.episode.findUnique({ where: { id } });
    return row ? mapEpisode(row) : null;
  }

  async findEpisodeBySlot(animeId: string, seasonId: string, episodeNumber: number): Promise<Episode | null> {
    const row = await this.prisma.episode.findUnique({
      where: { animeId_seasonId_episodeNumber: { animeId, seasonId, episodeNumber } },
    });
    return row ? mapEpisode(row) : null;
  }

  async findEpisodeBySourceAssetId(sourceAssetId: string): Promise<Episode | null> {
    const row = await this.prisma.episode.findUnique({ where: { sourceAssetId } });
    return row ? mapEpisode(row) : null;
  }

  async getEpisodeContext(id: string): Promise<EpisodeContext | null> {
    const row = await this.prisma.episode.findUnique({
      where: { id },
      include: { anime: true, season: true, sourceAsset: true },
    });
    if (!row) return null;
    return {
      episode: mapEpisode(row),
      anime: mapAnime(row.anime),
      season: mapSeason(row.season),
      sourceAsset: row.sourceAsset ? mapSource(row.sourceAsset) : null,
    };
  }

  async createEpisodeIfAbsent(input: CreateEpisodeInput): Promise<{ episode: Episode; created: boolean }> {
    const existing = await this.findEpisodeBySlot(input.animeId, input.seasonId, input.episodeNumber);
    if (existing) return { episode: existing, created: false };
    try {
      const created = await this.prisma.episode.create({
        data: {
          id: input.id,
          animeId: input.animeId,
          seasonId: input.seasonId,
          episodeNumber: input.episodeNumber,
          title: input.title,
          status: toStatus(input.status ?? 'discovered'),
          sourceAssetId: input.sourceAssetId,
        },
      });
      return { episode: mapEpisode(created), created: true };
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const raced = await this.findEpisodeBySlot(input.animeId, input.seasonId, input.episodeNumber);
      if (!raced) throw error;
      return { episode: raced, created: false };
    }
  }

  async updateEpisode(id: string, data: EpisodeUpdate): Promise<Episode> {
    const update: Prisma.EpisodeUpdateInput = {};
    if (data.title !== undefined) update.title = data.title;
    if (data.status !== undefined) update.status = toStatus(data.status);
    if (data.sourceAssetId !== undefined) {
      update.sourceAsset = data.sourceAssetId ? { connect: { id: data.sourceAssetId } } : { disconnect: true };
    }
    if (data.hlsMasterKey !== undefined) update.hlsMasterKey = data.hlsMasterKey;
    if (data.hlsPrefix !== undefined) update.hlsPrefix = data.hlsPrefix;
    if (data.durationSeconds !== undefined) update.durationSeconds = data.durationSeconds;
    if (data.width !== undefined) update.width = data.width;
    if (data.height !== undefined) update.height = data.height;
    if (data.qualities !== undefined) update.qualities = data.qualities as unknown as Prisma.InputJsonValue;
    if (data.audioTracks !== undefined) update.audioTracks = data.audioTracks as unknown as Prisma.InputJsonValue;
    if (data.subtitleTracks !== undefined) {
      update.subtitleTracks = data.subtitleTracks as unknown as Prisma.InputJsonValue;
    }
    if (data.unsupportedSubtitles !== undefined) {
      update.unsupportedSubtitles = data.unsupportedSubtitles as unknown as Prisma.InputJsonValue;
    }
    if (data.posterKey !== undefined) update.posterKey = data.posterKey;
    if (data.storyboardKey !== undefined) update.storyboardKey = data.storyboardKey;
    if (data.processingError !== undefined) update.processingError = data.processingError;
    if (data.reviewReason !== undefined) update.reviewReason = data.reviewReason;
    if (data.completedAt !== undefined) update.completedAt = data.completedAt;
    const row = await this.prisma.episode.update({ where: { id }, data: update });
    return mapEpisode(row);
  }

  async findSourceByKey(objectKey: string): Promise<SourceAsset | null> {
    const row = await this.prisma.sourceAsset.findUnique({ where: { objectKey } });
    return row ? mapSource(row) : null;
  }

  async findSourceById(id: string): Promise<SourceAsset | null> {
    const row = await this.prisma.sourceAsset.findUnique({ where: { id } });
    return row ? mapSource(row) : null;
  }

  async createSourceIfAbsent(input: CreateSourceInput): Promise<{ source: SourceAsset; created: boolean }> {
    const existing = await this.prisma.sourceAsset.findUnique({ where: { objectKey: input.objectKey } });
    if (existing) return { source: mapSource(existing), created: false };
    try {
      const created = await this.prisma.sourceAsset.create({
        data: {
          id: input.id,
          objectKey: input.objectKey,
          etag: input.etag,
          size: BigInt(input.size),
          lastModified: input.lastModified,
          extension: input.extension,
          fingerprint: input.fingerprint,
          status: toStatus(input.status),
          reviewReason: input.reviewReason,
          parsed: jsonOrNull(input.parsed),
          lastSeenScanId: input.lastSeenScanId,
        },
      });
      return { source: mapSource(created), created: true };
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const raced = await this.prisma.sourceAsset.findUnique({ where: { objectKey: input.objectKey } });
      if (!raced) throw error;
      return { source: mapSource(raced), created: false };
    }
  }

  async updateSource(id: string, data: SourceUpdate): Promise<SourceAsset> {
    const update: Prisma.SourceAssetUpdateInput = {};
    if (data.etag !== undefined) update.etag = data.etag;
    if (data.size !== undefined) update.size = BigInt(data.size);
    if (data.lastModified !== undefined) update.lastModified = data.lastModified;
    if (data.extension !== undefined) update.extension = data.extension;
    if (data.fingerprint !== undefined) update.fingerprint = data.fingerprint;
    if (data.status !== undefined) update.status = toStatus(data.status);
    if (data.reviewReason !== undefined) update.reviewReason = data.reviewReason;
    if (data.parsed !== undefined) update.parsed = jsonOrNull(data.parsed);
    if (data.lastSeenScanId !== undefined) update.lastSeenScanId = data.lastSeenScanId;
    if (data.missingAt !== undefined) update.missingAt = data.missingAt;
    if (data.lastSeenAt !== undefined) update.lastSeenAt = data.lastSeenAt;
    const row = await this.prisma.sourceAsset.update({ where: { id }, data: update });
    return mapSource(row);
  }

  async markMissingSources(scanId: string, missingAt: Date): Promise<number> {
    const result = await this.prisma.sourceAsset.updateMany({
      where: {
        missingAt: null,
        OR: [{ lastSeenScanId: { not: scanId } }, { lastSeenScanId: null }],
      },
      data: { missingAt },
    });
    return result.count;
  }

  async createJob(input: CreateJobInput): Promise<ProcessingJob> {
    const row = await this.prisma.processingJob.create({
      data: {
        id: input.id,
        episodeId: input.episodeId,
        sourceAssetId: input.sourceAssetId,
        maxAttempts: input.maxAttempts,
        reason: input.reason,
        status: DbStatus.QUEUED,
        logs: [],
      },
    });
    return mapJob(row);
  }

  async findJobById(id: string): Promise<ProcessingJob | null> {
    const row = await this.prisma.processingJob.findUnique({ where: { id } });
    return row ? mapJob(row) : null;
  }

  async findActiveJobByEpisode(episodeId: string): Promise<ProcessingJob | null> {
    const row = await this.prisma.processingJob.findFirst({
      where: { episodeId, status: { in: IN_FLIGHT_JOB_STATUSES.map(toStatus) } },
      orderBy: { queuedAt: 'desc' },
    });
    return row ? mapJob(row) : null;
  }

  async updateJob(id: string, data: JobUpdate): Promise<ProcessingJob> {
    const update: Prisma.ProcessingJobUpdateInput = {};
    if (data.status !== undefined) update.status = toStatus(data.status);
    if (data.attempt !== undefined) update.attempt = data.attempt;
    if (data.maxAttempts !== undefined) update.maxAttempts = data.maxAttempts;
    if (data.error !== undefined) update.error = data.error;
    if (data.logs !== undefined) update.logs = data.logs as unknown as Prisma.InputJsonValue;
    if (data.startedAt !== undefined) update.startedAt = data.startedAt;
    if (data.finishedAt !== undefined) update.finishedAt = data.finishedAt;
    const row = await this.prisma.processingJob.update({ where: { id }, data: update });
    return mapJob(row);
  }

  async listJobs(filter: JobFilter): Promise<{ items: JobContext[]; total: number }> {
    const where: Prisma.ProcessingJobWhereInput = {
      ...(filter.status ? { status: toStatus(filter.status) } : {}),
      ...(filter.episodeId ? { episodeId: filter.episodeId } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.processingJob.count({ where }),
      this.prisma.processingJob.findMany({
        where,
        orderBy: { queuedAt: 'desc' },
        skip: filter.offset,
        take: filter.limit,
        include: { episode: { include: { anime: true } } },
      }),
    ]);
    const items: JobContext[] = rows.map((row) => ({
      job: mapJob(row),
      episode: row.episode ? mapEpisode(row.episode) : null,
      anime: row.episode ? mapAnime(row.episode.anime) : null,
    }));
    return { items, total };
  }

  async claimNextJob(runnerId: string, now: Date): Promise<ProcessingJob | null> {
    // Optimistic claim: the conditional UPDATE only succeeds for one runner.
    const candidates = await this.prisma.processingJob.findMany({
      where: { status: DbStatus.QUEUED, availableAt: { lte: now } },
      orderBy: { queuedAt: 'asc' },
      take: 5,
      select: { id: true },
    });
    for (const candidate of candidates) {
      const claimed = await this.prisma.processingJob.updateMany({
        where: { id: candidate.id, status: DbStatus.QUEUED },
        data: { status: DbStatus.DOWNLOADING, runnerId, heartbeatAt: now, startedAt: now },
      });
      if (claimed.count === 1) {
        const row = await this.prisma.processingJob.findUnique({ where: { id: candidate.id } });
        if (row) return mapJob(row);
      }
    }
    return null;
  }

  async heartbeatJob(jobId: string, runnerId: string, now: Date): Promise<void> {
    await this.prisma.processingJob.updateMany({
      where: { id: jobId, runnerId },
      data: { heartbeatAt: now },
    });
  }

  async requeueJob(jobId: string, availableAt: Date): Promise<void> {
    await this.prisma.processingJob.update({
      where: { id: jobId },
      data: { status: DbStatus.QUEUED, runnerId: null, heartbeatAt: null, finishedAt: null, availableAt },
    });
  }

  async recoverStaleJobs(staleBefore: Date, now: Date): Promise<{ requeued: number; failed: number }> {
    const inFlight = IN_FLIGHT_JOB_STATUSES.filter((status) => status !== 'queued').map(toStatus);
    const rows = await this.prisma.processingJob.findMany({
      where: {
        status: { in: inFlight },
        OR: [
          { heartbeatAt: { lt: staleBefore } },
          { heartbeatAt: null, updatedAt: { lt: staleBefore } },
        ],
      },
    });
    let requeued = 0;
    let failed = 0;
    for (const row of rows) {
      // processor.run() records the attempt number as soon as an attempt starts.
      const retry = row.attempt < row.maxAttempts;
      // Conditional update so two recoverers never double-count the same job.
      const result = await this.prisma.processingJob.updateMany({
        where: { id: row.id, status: row.status, updatedAt: row.updatedAt },
        data: {
          status: retry ? DbStatus.QUEUED : DbStatus.FAILED,
          runnerId: null,
          heartbeatAt: null,
          availableAt: now,
          ...(retry
            ? {}
            : { finishedAt: now, error: row.error ?? 'Runner stopped responding before the job finished' }),
        },
      });
      if (result.count !== 1) continue;
      await this.prisma.episode.updateMany({
        where: { id: row.episodeId, status: { in: inFlight } },
        data: retry
          ? { status: DbStatus.QUEUED }
          : { status: DbStatus.FAILED, processingError: 'Runner stopped responding before the job finished' },
      });
      if (retry) requeued += 1;
      else failed += 1;
    }
    return { requeued, failed };
  }

  async countJobsByStatus(): Promise<Record<ProcessingStatus, number>> {
    const counts = emptyStatusCounts();
    const rows = await this.prisma.processingJob.groupBy({ by: ['status'], _count: { _all: true } });
    for (const row of rows) counts[fromStatus(row.status)] = row._count._all;
    return counts;
  }

  async countEpisodesByStatus(): Promise<Record<ProcessingStatus, number>> {
    const counts = emptyStatusCounts();
    const rows = await this.prisma.episode.groupBy({ by: ['status'], _count: { _all: true } });
    for (const row of rows) counts[fromStatus(row.status)] = row._count._all;
    return counts;
  }

  async countSourcesByStatus(): Promise<Record<ProcessingStatus, number>> {
    const counts = emptyStatusCounts();
    const rows = await this.prisma.sourceAsset.groupBy({ by: ['status'], _count: { _all: true } });
    for (const row of rows) counts[fromStatus(row.status)] = row._count._all;
    return counts;
  }
}
