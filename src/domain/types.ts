export const PROCESSING_STATUSES = [
  'discovered',
  'queued',
  'downloading',
  'probing',
  'transcoding',
  'uploading',
  'completed',
  'failed',
  'needs_review',
] as const;

export type ProcessingStatus = (typeof PROCESSING_STATUSES)[number];

export const ACTIVE_PROCESSING_STATUSES: readonly ProcessingStatus[] = [
  'discovered',
  'queued',
  'downloading',
  'probing',
  'transcoding',
  'uploading',
];

export const IN_FLIGHT_JOB_STATUSES: readonly ProcessingStatus[] = [
  'queued',
  'downloading',
  'probing',
  'transcoding',
  'uploading',
];

export type TransitionalStatus = 'downloading' | 'probing' | 'transcoding' | 'uploading';

export function isActiveStatus(status: ProcessingStatus): boolean {
  return ACTIVE_PROCESSING_STATUSES.includes(status);
}

export function isCompletedStatus(status: ProcessingStatus): boolean {
  return status === 'completed';
}

export interface Anime {
  id: string;
  title: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Season {
  id: string;
  animeId: string;
  number: number;
  anilistId: number | null;
  malId: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export type SubtitleKind = 'captions';

export interface Rendition {
  quality: string;
  width: number;
  height: number;
  bandwidth: number;
  codecs: string;
  playlistKey: string;
}

export interface AudioTrack {
  label: string;
  language: string;
  default: boolean;
  groupId: string;
  playlistKey: string;
  channels: number;
  sourceStreamIndex: number;
}

export interface SubtitleTrack {
  label: string;
  language: string;
  default: boolean;
  kind: SubtitleKind;
  vttKey: string;
  originalKey: string | null;
  sourceCodec: string;
  sourceStreamIndex: number;
  styling: 'plain';
}

export interface UnsupportedSubtitle {
  label: string;
  language: string;
  codec: string;
  reason: string;
  sourceStreamIndex: number;
}

export interface Episode {
  id: string;
  animeId: string;
  seasonId: string;
  episodeNumber: number;
  title: string | null;
  status: ProcessingStatus;
  sourceAssetId: string | null;
  hlsMasterKey: string | null;
  hlsPrefix: string | null;
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
  qualities: Rendition[];
  audioTracks: AudioTrack[];
  subtitleTracks: SubtitleTrack[];
  unsupportedSubtitles: UnsupportedSubtitle[];
  posterKey: string | null;
  storyboardKey: string | null;
  processingError: string | null;
  reviewReason: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SourceAsset {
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
  lastSeenScanId: string | null;
  missingAt: Date | null;
  firstSeenAt: Date;
  lastSeenAt: Date;
  updatedAt: Date;
}

export interface ParsedEpisodeMetadata {
  animeTitle: string;
  animeSlug: string;
  seasonNumber: number;
  episodeNumber: number;
  episodeTitle: string | null;
  extension: string;
  marker: string;
}

export type JobLogLevel = 'info' | 'warn' | 'error';

export interface JobLogEntry {
  at: string;
  level: JobLogLevel;
  message: string;
  details?: Record<string, unknown>;
}

export interface ProcessingJob {
  id: string;
  episodeId: string;
  sourceAssetId: string | null;
  status: ProcessingStatus;
  attempt: number;
  maxAttempts: number;
  reason: string;
  error: string | null;
  logs: JobLogEntry[];
  queuedAt: Date;
  availableAt: Date;
  runnerId: string | null;
  heartbeatAt: Date | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  updatedAt: Date;
}

export interface AnimeSummary {
  anime: Anime;
  seasonsCount: number;
  episodeCount: number;
  availableEpisodeCount: number;
}

export interface EpisodeContext {
  episode: Episode;
  anime: Anime;
  season: Season;
  sourceAsset: SourceAsset | null;
}

export interface JobContext {
  job: ProcessingJob;
  episode: Episode | null;
  anime: Anime | null;
}

export interface EpisodeUpdate {
  title?: string | null;
  status?: ProcessingStatus;
  sourceAssetId?: string | null;
  hlsMasterKey?: string | null;
  hlsPrefix?: string | null;
  durationSeconds?: number | null;
  width?: number | null;
  height?: number | null;
  qualities?: Rendition[];
  audioTracks?: AudioTrack[];
  subtitleTracks?: SubtitleTrack[];
  unsupportedSubtitles?: UnsupportedSubtitle[];
  posterKey?: string | null;
  storyboardKey?: string | null;
  processingError?: string | null;
  reviewReason?: string | null;
  completedAt?: Date | null;
}

export interface SourceUpdate {
  etag?: string;
  size?: number;
  lastModified?: Date;
  extension?: string;
  fingerprint?: string;
  status?: ProcessingStatus;
  reviewReason?: string | null;
  parsed?: ParsedEpisodeMetadata | null;
  lastSeenScanId?: string | null;
  missingAt?: Date | null;
  lastSeenAt?: Date;
}

export interface JobUpdate {
  status?: ProcessingStatus;
  attempt?: number;
  maxAttempts?: number;
  error?: string | null;
  logs?: JobLogEntry[];
  startedAt?: Date | null;
  finishedAt?: Date | null;
}
