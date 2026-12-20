import {
  IN_FLIGHT_JOB_STATUSES,
  PROCESSING_STATUSES,
  type Anime,
  type AnimeSummary,
  type Episode,
  type EpisodeContext,
  type EpisodeUpdate,
  type JobContext,
  type JobUpdate,
  type ProcessingJob,
  type ProcessingStatus,
  type Season,
  type SourceAsset,
  type SourceUpdate,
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

function clone<T>(value: T): T {
  return structuredClone(value);
}

function emptyStatusCounts(): Record<ProcessingStatus, number> {
  return Object.fromEntries(PROCESSING_STATUSES.map((status) => [status, 0])) as Record<ProcessingStatus, number>;
}

/**
 * In-memory repository used by tests and by lightweight local experiments.
 * It implements the same contract as PrismaRepository; production never uses it.
 */
export class InMemoryRepository implements Repository {
  private readonly anime = new Map<string, Anime>();
  private readonly seasons = new Map<string, Season>();
  private readonly episodes = new Map<string, Episode>();
  private readonly sources = new Map<string, SourceAsset>();
  private readonly jobs = new Map<string, ProcessingJob>();

  async healthCheck(): Promise<void> {}

  async close(): Promise<void> {}

  async searchAnime(query: string, limit: number, offset: number): Promise<SearchResult> {
    const needle = query.trim().toLowerCase();
    const matches = [...this.anime.values()]
      .filter((item) => !needle || item.title.toLowerCase().includes(needle) || item.slug.includes(needle.replace(/\s+/g, '-')))
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((item) => this.buildSummary(item));
    return { items: matches.slice(offset, offset + limit).map(clone), total: matches.length };
  }

  async findAnimeById(id: string): Promise<Anime | null> {
    const found = this.anime.get(id);
    return found ? clone(found) : null;
  }

  async findAnimeBySlug(slug: string): Promise<Anime | null> {
    const found = [...this.anime.values()].find((item) => item.slug === slug);
    return found ? clone(found) : null;
  }

  async createAnimeIfAbsent(input: CreateAnimeInput): Promise<Anime> {
    const bySlug = [...this.anime.values()].find((item) => item.slug === input.slug);
    if (bySlug) return clone(bySlug);
    const now = new Date();
    const created: Anime = { ...input, createdAt: now, updatedAt: now };
    this.anime.set(created.id, created);
    return clone(created);
  }

  private buildSummary(anime: Anime): AnimeSummary {
    const seasons = [...this.seasons.values()].filter((season) => season.animeId === anime.id);
    const episodes = [...this.episodes.values()].filter((episode) => episode.animeId === anime.id);
    return {
      anime,
      seasonsCount: seasons.length,
      episodeCount: episodes.length,
      availableEpisodeCount: episodes.filter(
        (episode) => episode.status === 'completed' && episode.hlsMasterKey !== null,
      ).length,
    };
  }

  async getAnimeSummary(animeId: string): Promise<AnimeSummary | null> {
    const anime = this.anime.get(animeId);
    return anime ? clone(this.buildSummary(anime)) : null;
  }

  async listSeasons(animeId: string): Promise<Season[]> {
    return [...this.seasons.values()]
      .filter((season) => season.animeId === animeId)
      .sort((a, b) => a.number - b.number)
      .map(clone);
  }

  async createSeasonIfAbsent(input: CreateSeasonInput): Promise<Season> {
    const existing = [...this.seasons.values()].find(
      (season) => season.animeId === input.animeId && season.number === input.number,
    );
    if (existing) return clone(existing);
    const now = new Date();
    const created: Season = { ...input, anilistId: null, malId: null, createdAt: now, updatedAt: now };
    this.seasons.set(created.id, created);
    return clone(created);
  }

  async findSeasonByExternalId(
    provider: ExternalIdProvider,
    externalId: number,
  ): Promise<{ season: Season; anime: Anime } | null> {
    const season = [...this.seasons.values()].find((item) =>
      provider === 'anilist' ? item.anilistId === externalId : item.malId === externalId,
    );
    if (!season) return null;
    const anime = this.anime.get(season.animeId);
    return anime ? clone({ season, anime }) : null;
  }

  async setSeasonExternalIds(seasonId: string, ids: SeasonExternalIds): Promise<Season> {
    const season = this.seasons.get(seasonId);
    if (!season) throw new NotFoundError('SEASON_NOT_FOUND', 'Season not found');
    for (const [field, value] of [
      ['anilistId', ids.anilistId],
      ['malId', ids.malId],
    ] as const) {
      if (value === undefined || value === null) continue;
      const clash = [...this.seasons.values()].find((item) => item.id !== seasonId && item[field] === value);
      if (clash) throw new ConflictError('EXTERNAL_ID_IN_USE', `${field} ${value} is already linked to another season`);
    }
    if (ids.anilistId !== undefined) season.anilistId = ids.anilistId;
    if (ids.malId !== undefined) season.malId = ids.malId;
    season.updatedAt = new Date();
    return clone(season);
  }

  async listSeasonsMissingExternalIds(): Promise<Array<{ season: Season; anime: Anime }>> {
    return [...this.seasons.values()]
      .filter((season) => season.anilistId === null || season.malId === null)
      .flatMap((season) => {
        const anime = this.anime.get(season.animeId);
        return anime ? [clone({ season, anime })] : [];
      });
  }

  async listCompletedEpisodes(animeId: string, seasonNumber?: number): Promise<Episode[]> {
    const seasonIds =
      seasonNumber === undefined
        ? null
        : new Set(
            [...this.seasons.values()]
              .filter((season) => season.animeId === animeId && season.number === seasonNumber)
              .map((season) => season.id),
          );
    return [...this.episodes.values()]
      .filter(
        (episode) =>
          episode.animeId === animeId && episode.status === 'completed' && episode.hlsMasterKey !== null,
      )
      .filter((episode) => seasonIds === null || seasonIds.has(episode.seasonId))
      .sort((a, b) => a.episodeNumber - b.episodeNumber)
      .map(clone);
  }

  async findEpisodeById(id: string): Promise<Episode | null> {
    const found = this.episodes.get(id);
    return found ? clone(found) : null;
  }

  async findEpisodeBySlot(animeId: string, seasonId: string, episodeNumber: number): Promise<Episode | null> {
    const found = [...this.episodes.values()].find(
      (episode) =>
        episode.animeId === animeId && episode.seasonId === seasonId && episode.episodeNumber === episodeNumber,
    );
    return found ? clone(found) : null;
  }

  async findEpisodeBySourceAssetId(sourceAssetId: string): Promise<Episode | null> {
    const found = [...this.episodes.values()].find((episode) => episode.sourceAssetId === sourceAssetId);
    return found ? clone(found) : null;
  }

  async getEpisodeContext(id: string): Promise<EpisodeContext | null> {
    const episode = this.episodes.get(id);
    if (!episode) return null;
    const anime = this.anime.get(episode.animeId);
    const season = this.seasons.get(episode.seasonId);
    if (!anime || !season) return null;
    const sourceAsset = episode.sourceAssetId ? this.sources.get(episode.sourceAssetId) ?? null : null;
    return clone({ episode, anime, season, sourceAsset });
  }

  async createEpisodeIfAbsent(input: CreateEpisodeInput): Promise<{ episode: Episode; created: boolean }> {
    const existing = await this.findEpisodeBySlot(input.animeId, input.seasonId, input.episodeNumber);
    if (existing) return { episode: existing, created: false };
    const now = new Date();
    const created: Episode = {
      id: input.id,
      animeId: input.animeId,
      seasonId: input.seasonId,
      episodeNumber: input.episodeNumber,
      title: input.title,
      status: input.status ?? 'discovered',
      sourceAssetId: input.sourceAssetId,
      hlsMasterKey: null,
      hlsPrefix: null,
      durationSeconds: null,
      width: null,
      height: null,
      qualities: [],
      audioTracks: [],
      subtitleTracks: [],
      unsupportedSubtitles: [],
      posterKey: null,
      storyboardKey: null,
      processingError: null,
      reviewReason: null,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.episodes.set(created.id, created);
    return { episode: clone(created), created: true };
  }

  async updateEpisode(id: string, data: EpisodeUpdate): Promise<Episode> {
    const existing = this.episodes.get(id);
    if (!existing) throw new Error(`Episode not found: ${id}`);
    const updated: Episode = { ...existing, ...clone(data), updatedAt: new Date() };
    this.episodes.set(id, updated);
    return clone(updated);
  }

  async findSourceByKey(objectKey: string): Promise<SourceAsset | null> {
    const found = [...this.sources.values()].find((source) => source.objectKey === objectKey);
    return found ? clone(found) : null;
  }

  async findSourceById(id: string): Promise<SourceAsset | null> {
    const found = this.sources.get(id);
    return found ? clone(found) : null;
  }

  async createSourceIfAbsent(input: CreateSourceInput): Promise<{ source: SourceAsset; created: boolean }> {
    const existing = await this.findSourceByKey(input.objectKey);
    if (existing) return { source: existing, created: false };
    const now = new Date();
    const created: SourceAsset = {
      ...clone(input),
      lastSeenScanId: input.lastSeenScanId,
      missingAt: null,
      firstSeenAt: now,
      lastSeenAt: now,
      updatedAt: now,
    };
    this.sources.set(created.id, created);
    return { source: clone(created), created: true };
  }

  async updateSource(id: string, data: SourceUpdate): Promise<SourceAsset> {
    const existing = this.sources.get(id);
    if (!existing) throw new Error(`Source asset not found: ${id}`);
    const updated: SourceAsset = { ...existing, ...clone(data), updatedAt: new Date() };
    if (data.lastSeenScanId !== undefined || data.missingAt !== undefined) {
      updated.lastSeenAt = data.lastSeenAt ?? new Date();
    }
    this.sources.set(id, updated);
    return clone(updated);
  }

  async markMissingSources(scanId: string, missingAt: Date): Promise<number> {
    let count = 0;
    for (const source of this.sources.values()) {
      if (source.lastSeenScanId !== scanId && source.missingAt === null) {
        source.missingAt = missingAt;
        source.updatedAt = new Date();
        count += 1;
      }
    }
    return count;
  }

  async createJob(input: CreateJobInput): Promise<ProcessingJob> {
    if (this.jobs.has(input.id)) throw new Error(`Job id already exists: ${input.id}`);
    const now = new Date();
    const job: ProcessingJob = {
      id: input.id,
      episodeId: input.episodeId,
      sourceAssetId: input.sourceAssetId,
      status: 'queued',
      attempt: 0,
      maxAttempts: input.maxAttempts,
      reason: input.reason,
      error: null,
      logs: [],
      queuedAt: now,
      availableAt: now,
      runnerId: null,
      heartbeatAt: null,
      startedAt: null,
      finishedAt: null,
      updatedAt: now,
    };
    this.jobs.set(job.id, job);
    return clone(job);
  }

  async findJobById(id: string): Promise<ProcessingJob | null> {
    const found = this.jobs.get(id);
    return found ? clone(found) : null;
  }

  async findActiveJobByEpisode(episodeId: string): Promise<ProcessingJob | null> {
    const candidates = [...this.jobs.values()]
      .filter((job) => job.episodeId === episodeId && IN_FLIGHT_JOB_STATUSES.includes(job.status))
      .sort((a, b) => b.queuedAt.getTime() - a.queuedAt.getTime());
    return candidates[0] ? clone(candidates[0]) : null;
  }

  async updateJob(id: string, data: JobUpdate): Promise<ProcessingJob> {
    const existing = this.jobs.get(id);
    if (!existing) throw new Error(`Job not found: ${id}`);
    const updated: ProcessingJob = { ...existing, ...clone(data), updatedAt: new Date() };
    this.jobs.set(id, updated);
    return clone(updated);
  }

  async listJobs(filter: JobFilter): Promise<{ items: JobContext[]; total: number }> {
    const filtered = [...this.jobs.values()]
      .filter((job) => (filter.status ? job.status === filter.status : true))
      .filter((job) => (filter.episodeId ? job.episodeId === filter.episodeId : true))
      .sort((a, b) => b.queuedAt.getTime() - a.queuedAt.getTime());
    const items: JobContext[] = filtered.slice(filter.offset, filter.offset + filter.limit).map((job) => {
      const episode = this.episodes.get(job.episodeId) ?? null;
      return clone({
        job,
        episode,
        anime: episode ? this.anime.get(episode.animeId) ?? null : null,
      });
    });
    return { items, total: filtered.length };
  }

  async claimNextJob(runnerId: string, now: Date): Promise<ProcessingJob | null> {
    const next = [...this.jobs.values()]
      .filter((job) => job.status === 'queued' && job.availableAt.getTime() <= now.getTime())
      .sort((a, b) => a.queuedAt.getTime() - b.queuedAt.getTime())[0];
    if (!next) return null;
    next.status = 'downloading';
    next.runnerId = runnerId;
    next.heartbeatAt = now;
    next.startedAt = next.startedAt ?? now;
    next.updatedAt = now;
    return clone(next);
  }

  async heartbeatJob(jobId: string, runnerId: string, now: Date): Promise<void> {
    const job = this.jobs.get(jobId);
    if (job && job.runnerId === runnerId) job.heartbeatAt = now;
  }

  async requeueJob(jobId: string, availableAt: Date): Promise<void> {
    const job = this.jobs.get(jobId);
    if (!job) return;
    job.status = 'queued';
    job.runnerId = null;
    job.heartbeatAt = null;
    job.finishedAt = null;
    job.availableAt = availableAt;
    job.updatedAt = new Date();
  }

  async recoverStaleJobs(staleBefore: Date, now: Date): Promise<{ requeued: number; failed: number }> {
    let requeued = 0;
    let failed = 0;
    for (const job of this.jobs.values()) {
      if (!IN_FLIGHT_JOB_STATUSES.includes(job.status) || job.status === 'queued') continue;
      const lastSeen = job.heartbeatAt ?? job.updatedAt;
      if (lastSeen.getTime() >= staleBefore.getTime()) continue;
      if (job.attempt < job.maxAttempts) {
        job.status = 'queued';
        job.availableAt = now;
        requeued += 1;
      } else {
        job.status = 'failed';
        job.error = job.error ?? 'Runner stopped responding before the job finished';
        job.finishedAt = now;
        failed += 1;
      }
      job.runnerId = null;
      job.heartbeatAt = null;
      job.updatedAt = now;
      const episode = this.episodes.get(job.episodeId);
      if (episode) {
        episode.status = job.status === 'queued' ? 'queued' : 'failed';
        if (job.status === 'failed') episode.processingError = job.error;
        episode.updatedAt = now;
      }
    }
    return { requeued, failed };
  }

  async countJobsByStatus(): Promise<Record<ProcessingStatus, number>> {
    const counts = emptyStatusCounts();
    for (const job of this.jobs.values()) counts[job.status] += 1;
    return counts;
  }

  async countEpisodesByStatus(): Promise<Record<ProcessingStatus, number>> {
    const counts = emptyStatusCounts();
    for (const episode of this.episodes.values()) counts[episode.status] += 1;
    return counts;
  }

  async countSourcesByStatus(): Promise<Record<ProcessingStatus, number>> {
    const counts = emptyStatusCounts();
    for (const source of this.sources.values()) counts[source.status] += 1;
    return counts;
  }
}
