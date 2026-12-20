import type {
  Anime,
  AnimeSummary,
  Episode,
  EpisodeContext,
  EpisodeUpdate,
  JobContext,
  JobUpdate,
  ParsedEpisodeMetadata,
  ProcessingJob,
  ProcessingStatus,
  Season,
  SourceAsset,
  SourceUpdate,
} from '../domain/types';

export interface SearchResult {
  items: AnimeSummary[];
  total: number;
}

export interface CreateAnimeInput {
  id: string;
  title: string;
  slug: string;
}

export interface CreateSeasonInput {
  id: string;
  animeId: string;
  number: number;
}

export interface CreateEpisodeInput {
  id: string;
  animeId: string;
  seasonId: string;
  episodeNumber: number;
  title: string | null;
  sourceAssetId: string;
  status?: ProcessingStatus;
}

export interface CreateSourceInput {
  id: string;
  objectKey: string;
  etag: string;
  size: number;
  lastModified: Date;
  extension: string;
  fingerprint: string;
  status: ProcessingStatus;
  reviewReason: string | null;
  parsed: ParsedEpisodeMetadata | null;
  lastSeenScanId: string;
}

export interface CreateJobInput {
  id: string;
  episodeId: string;
  sourceAssetId: string | null;
  maxAttempts: number;
  reason: string;
}

export type ExternalIdProvider = 'anilist' | 'mal';

export interface SeasonExternalIds {
  anilistId?: number | null;
  malId?: number | null;
}

export interface JobFilter {
  status?: ProcessingStatus;
  episodeId?: string;
  limit: number;
  offset: number;
}

export interface Repository {
  healthCheck(): Promise<void>;
  close(): Promise<void>;

  searchAnime(query: string, limit: number, offset: number): Promise<SearchResult>;
  findAnimeById(id: string): Promise<Anime | null>;
  findAnimeBySlug(slug: string): Promise<Anime | null>;
  createAnimeIfAbsent(input: CreateAnimeInput): Promise<Anime>;
  getAnimeSummary(animeId: string): Promise<AnimeSummary | null>;
  listSeasons(animeId: string): Promise<Season[]>;
  createSeasonIfAbsent(input: CreateSeasonInput): Promise<Season>;
  listCompletedEpisodes(animeId: string, seasonNumber?: number): Promise<Episode[]>;
  /** Resolve an AniList (`/s-1/…`) or MyAnimeList (`/s-2/…`) id to its Kowaii season. */
  findSeasonByExternalId(
    provider: ExternalIdProvider,
    externalId: number,
  ): Promise<{ season: Season; anime: Anime } | null>;
  /** Throws ConflictError when an id is already linked to another season. */
  setSeasonExternalIds(seasonId: string, ids: SeasonExternalIds): Promise<Season>;
  listSeasonsMissingExternalIds(): Promise<Array<{ season: Season; anime: Anime }>>;

  findEpisodeById(id: string): Promise<Episode | null>;
  findEpisodeBySlot(animeId: string, seasonId: string, episodeNumber: number): Promise<Episode | null>;
  findEpisodeBySourceAssetId(sourceAssetId: string): Promise<Episode | null>;
  getEpisodeContext(id: string): Promise<EpisodeContext | null>;
  createEpisodeIfAbsent(input: CreateEpisodeInput): Promise<{ episode: Episode; created: boolean }>;
  updateEpisode(id: string, data: EpisodeUpdate): Promise<Episode>;

  findSourceByKey(objectKey: string): Promise<SourceAsset | null>;
  findSourceById(id: string): Promise<SourceAsset | null>;
  createSourceIfAbsent(input: CreateSourceInput): Promise<{ source: SourceAsset; created: boolean }>;
  updateSource(id: string, data: SourceUpdate): Promise<SourceAsset>;
  markMissingSources(scanId: string, missingAt: Date): Promise<number>;

  createJob(input: CreateJobInput): Promise<ProcessingJob>;
  findJobById(id: string): Promise<ProcessingJob | null>;
  findActiveJobByEpisode(episodeId: string): Promise<ProcessingJob | null>;
  updateJob(id: string, data: JobUpdate): Promise<ProcessingJob>;
  listJobs(filter: JobFilter): Promise<{ items: JobContext[]; total: number }>;
  /**
   * DB queue: atomically claim the oldest runnable `queued` job. Returns null
   * when nothing is runnable. The returned job is already marked `downloading`.
   */
  claimNextJob(runnerId: string, now: Date): Promise<ProcessingJob | null>;
  heartbeatJob(jobId: string, runnerId: string, now: Date): Promise<void>;
  /** Re-queue a job after a failed attempt that still has retries left. */
  requeueJob(jobId: string, availableAt: Date): Promise<void>;
  /**
   * Recover jobs whose runner disappeared (no heartbeat since `staleBefore`):
   * back to `queued` when attempts remain, otherwise `failed`.
   */
  recoverStaleJobs(staleBefore: Date, now: Date): Promise<{ requeued: number; failed: number }>;
  countJobsByStatus(): Promise<Record<ProcessingStatus, number>>;
  countEpisodesByStatus(): Promise<Record<ProcessingStatus, number>>;
  countSourcesByStatus(): Promise<Record<ProcessingStatus, number>>;
}
