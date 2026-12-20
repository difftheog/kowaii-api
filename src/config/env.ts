import 'dotenv/config';
import path from 'node:path';
import { z } from 'zod';

const emptyToUndefined = (value: unknown): unknown =>
  value === '' || value === undefined || value === null ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());

const booleanString = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') return value;
    return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
  });

const intString = (fallback: number, min: number, max: number) =>
  z.preprocess(
    (value) => (value === '' || value === undefined || value === null ? fallback : value),
    z.coerce.number().int().min(min).max(max),
  );

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: intString(3000, 1, 65535),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  TRUST_PROXY: booleanString.optional(),
  // Set automatically on Vercel. Serverless hosts cannot run the scanner timer, FFmpeg or BullMQ workers.
  SERVERLESS: booleanString.optional(),

  CORS_ORIGINS: z.string().default('https://kowaii.bond,https://www.kowaii.bond'),
  // Who may put the player in an iframe (CSP frame-ancestors). '*' = anyone (it is an embed product).
  EMBED_FRAME_ANCESTORS: z.string().default('*'),
  PUBLIC_RATE_LIMIT_MAX: intString(120, 1, 100000),
  PUBLIC_RATE_LIMIT_WINDOW: z.string().default('1 minute'),

  STORAGE_DRIVER: z.enum(['r2', 'local']).default('r2'),
  LOCAL_STORAGE_DIR: z.string().default('./.local-r2'),

  R2_ACCOUNT_ID: optionalString,
  R2_ACCESS_KEY_ID: optionalString,
  R2_SECRET_ACCESS_KEY: optionalString,
  R2_BUCKET_NAME: z.string().min(1).default('kowaii-videos'),
  R2_ENDPOINT: optionalUrl,
  CDN_BASE_URL: z.string().url().default('https://cdn.kowaii.bond'),

  DATABASE_URL: optionalString,
  REDIS_URL: optionalString,

  QUEUE_DRIVER: z.enum(['db', 'bullmq', 'inline']).default('db'),
  PROCESSING_QUEUE_NAME: z.string().default('kowaii-video-processing'),
  JOB_ATTEMPTS: intString(3, 1, 10),
  JOB_BACKOFF_MS: intString(30000, 0, 3600000),
  FFMPEG_CONCURRENCY: intString(1, 1, 16),
  WORK_DIR: z.string().default('./.work'),

  API_SECRET: optionalString,

  // Optional: wake the GitHub Actions worker right after a scan finds new videos.
  WORKER_GITHUB_REPO: optionalString, // "owner/repo"
  WORKER_GITHUB_TOKEN: optionalString, // fine-grained token, Actions: read & write
  WORKER_GITHUB_WORKFLOW: z.string().default('worker.yml'),
  WORKER_GITHUB_REF: z.string().default('main'),
  // Worker run limits (npm run worker:once).
  WORKER_MAX_MINUTES: intString(300, 1, 1440),
  WORKER_STALE_MINUTES: intString(15, 2, 1440),
  WORKER_SCAN: booleanString.default(true),
  ANILIST_AUTOLINK: booleanString.default(true),

  SCANNER_ENABLED: booleanString.default(true),
  SCAN_INTERVAL_SECONDS: intString(300, 10, 86400),
  DISCOVERY_PREFIXES: z.string().default('anime/,uploads/'),

  FFMPEG_PATH: z.string().default('ffmpeg'),
  FFPROBE_PATH: z.string().default('ffprobe'),
  HWACCEL: z.enum(['auto', 'none', 'nvenc', 'qsv', 'vaapi']).default('auto'),
  FFMPEG_PRESET: z.string().default('medium'),
  VIDEO_CRF: intString(21, 0, 51),
  VIDEO_MAXRATE: optionalString,
  VIDEO_BUFSIZE: optionalString,
  AUDIO_BITRATE: z.string().default('128k'),
  HLS_SEGMENT_DURATION: intString(5, 2, 15),
  FFMPEG_THREADS: intString(0, 0, 256),
  FFMPEG_TIMEOUT_SECONDS: intString(14400, 30, 86400),
  THUMBNAIL_WIDTH: intString(320, 160, 640),
  THUMBNAIL_INTERVAL_SECONDS: intString(10, 2, 60),
  DEFAULT_AUDIO_LANGUAGE: z.string().default('ja'),
  DEFAULT_SUBTITLE_LANGUAGE: z.string().default('en'),
  CACHE_CONTROL_PLAYLIST: z.string().default('public, max-age=60'),
  CACHE_CONTROL_MEDIA: z.string().default('public, max-age=3600'),
});

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  host: string;
  logLevel: string;
  trustProxy: boolean;
  serverless: boolean;
  embedFrameAncestors: string[] | '*';
  corsOrigins: string[] | '*';
  publicRateLimitMax: number;
  publicRateLimitWindow: string;
  storageDriver: 'r2' | 'local';
  localStorageDir: string;
  r2: {
    accountId: string;
    accessKeyId: string;
    secretAccessKey: string;
    bucketName: string;
    endpoint: string;
  } | null;
  cdnBaseUrl: string;
  databaseUrl: string | null;
  redisUrl: string | null;
  queueDriver: 'db' | 'bullmq' | 'inline';
  processingQueueName: string;
  jobAttempts: number;
  jobBackoffMs: number;
  ffmpegConcurrency: number;
  workDir: string;
  apiSecret: string;
  workerDispatch: { repo: string; token: string; workflow: string; ref: string } | null;
  workerMaxMs: number;
  workerStaleMs: number;
  workerScan: boolean;
  anilistAutolink: boolean;
  scannerEnabled: boolean;
  scanIntervalSeconds: number;
  discoveryPrefixes: string[];
  ffmpegPath: string;
  ffprobePath: string;
  hwaccel: 'auto' | 'none' | 'nvenc' | 'qsv' | 'vaapi';
  ffmpegPreset: string;
  videoCrf: number;
  videoMaxrate: string | null;
  videoBufsize: string | null;
  audioBitrate: string;
  hlsSegmentDuration: number;
  ffmpegThreads: number;
  ffmpegTimeoutMs: number;
  thumbnailWidth: number;
  thumbnailIntervalSeconds: number;
  defaultAudioLanguage: string;
  defaultSubtitleLanguage: string;
  cacheControlPlaylist: string;
  cacheControlMedia: string;
};

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export function normalizePrefix(prefix: string): string {
  const trimmed = prefix.trim().replace(/^\/+/, '');
  if (!trimmed) return '';
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

function parsePrefixes(raw: string): string[] {
  const prefixes = raw
    .split(',')
    .map(normalizePrefix)
    .filter((prefix) => prefix.length > 0);
  const unique = [...new Set(prefixes)];
  for (const prefix of unique) {
    if (prefix === 'processed/' || prefix.startsWith('processed/')) {
      throw new ConfigError('DISCOVERY_PREFIXES must not include the processed/ output prefix');
    }
    if (prefix.includes('..') || prefix.includes('\\') || /[\u0000-\u001f]/.test(prefix)) {
      throw new ConfigError(`Invalid discovery prefix: ${prefix}`);
    }
  }
  return unique.length > 0 ? unique : ['anime/', 'uploads/'];
}

function parseCorsOrigins(raw: string): string[] | '*' {
  const values = raw
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (values.includes('*')) return '*';
  return values.length > 0 ? [...new Set(values)] : [];
}

function parseFrameAncestors(raw: string): string[] | '*' {
  const values = raw
    .split(',')
    .map((value) => value.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  if (values.length === 0 || values.includes('*')) return '*';
  return [...new Set(values)];
}

export function loadConfig(env: NodeJS.ProcessEnv | Record<string, unknown> = process.env): AppConfig {
  const parsed = rawEnvSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new ConfigError(`Invalid environment configuration: ${details}`);
  }
  const e = parsed.data;
  const nodeEnv = e.NODE_ENV;
  const isProduction = nodeEnv === 'production';

  if (isProduction) {
    if (!e.API_SECRET || e.API_SECRET.length < 32) {
      throw new ConfigError('API_SECRET must be set to at least 32 characters in production');
    }
    if (e.QUEUE_DRIVER === 'inline') {
      throw new ConfigError('QUEUE_DRIVER=inline is not allowed in production; use db (default) or bullmq');
    }
    if (e.STORAGE_DRIVER !== 'r2') {
      throw new ConfigError('STORAGE_DRIVER=local is not allowed in production; use Cloudflare R2');
    }
  }
  if (!e.API_SECRET || e.API_SECRET.length < 16) {
    throw new ConfigError('API_SECRET must be set to at least 16 characters (32+ in production)');
  }
  if (!e.DATABASE_URL) {
    throw new ConfigError('DATABASE_URL is required');
  }
  if (e.QUEUE_DRIVER === 'bullmq' && !e.REDIS_URL) {
    throw new ConfigError('REDIS_URL is required when QUEUE_DRIVER=bullmq');
  }

  const serverless = e.SERVERLESS ?? Boolean((env as Record<string, unknown>).VERCEL);
  if (serverless && e.QUEUE_DRIVER === 'bullmq') {
    throw new ConfigError('QUEUE_DRIVER=bullmq needs a long-running worker; use QUEUE_DRIVER=db on serverless hosts');
  }

  let r2: AppConfig['r2'] = null;
  if (e.STORAGE_DRIVER === 'r2') {
    const accountId = e.R2_ACCOUNT_ID ?? '';
    const accessKeyId = e.R2_ACCESS_KEY_ID ?? '';
    const secretAccessKey = e.R2_SECRET_ACCESS_KEY ?? '';
    const endpoint = (
      e.R2_ENDPOINT ?? (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : '')
    ).replace(/\/+$/, '');
    if (!accountId || !accessKeyId || !secretAccessKey || !endpoint) {
      throw new ConfigError(
        'R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET_NAME are required when STORAGE_DRIVER=r2',
      );
    }
    if (!/^https:\/\//i.test(endpoint)) {
      throw new ConfigError('R2_ENDPOINT must use https://');
    }
    r2 = { accountId, accessKeyId, secretAccessKey, bucketName: e.R2_BUCKET_NAME, endpoint };
  }

  if (!/^https?:\/\//i.test(e.CDN_BASE_URL)) {
    throw new ConfigError('CDN_BASE_URL must be an http(s) URL');
  }
  const cdnBaseUrl = e.CDN_BASE_URL.replace(/\/+$/, '');
  if (isProduction && !cdnBaseUrl.startsWith('https://')) {
    throw new ConfigError('CDN_BASE_URL must use https:// in production');
  }
  const cdnHost = new URL(cdnBaseUrl).hostname.toLowerCase();
  if (isProduction && e.STORAGE_DRIVER === 'r2') {
    if (cdnHost.endsWith('.r2.cloudflarestorage.com') || (r2 && cdnBaseUrl === r2.endpoint.replace(/\/+$/, ''))) {
      throw new ConfigError('CDN_BASE_URL must be the public custom domain, not the R2 S3 API endpoint');
    }
  }
  if (e.HLS_SEGMENT_DURATION < 4 && isProduction) {
    throw new ConfigError('HLS_SEGMENT_DURATION must be at least 4 seconds in production');
  }

  return {
    nodeEnv,
    port: e.PORT,
    host: e.HOST,
    logLevel: e.LOG_LEVEL,
    trustProxy: e.TRUST_PROXY ?? serverless,
    serverless,
    embedFrameAncestors: parseFrameAncestors(e.EMBED_FRAME_ANCESTORS),
    corsOrigins: parseCorsOrigins(e.CORS_ORIGINS),
    publicRateLimitMax: e.PUBLIC_RATE_LIMIT_MAX,
    publicRateLimitWindow: e.PUBLIC_RATE_LIMIT_WINDOW,
    storageDriver: e.STORAGE_DRIVER,
    localStorageDir: path.resolve(e.LOCAL_STORAGE_DIR),
    r2,
    cdnBaseUrl,
    databaseUrl: e.DATABASE_URL,
    redisUrl: e.REDIS_URL ?? null,
    queueDriver: e.QUEUE_DRIVER,
    processingQueueName: e.PROCESSING_QUEUE_NAME,
    jobAttempts: e.JOB_ATTEMPTS,
    jobBackoffMs: e.JOB_BACKOFF_MS,
    ffmpegConcurrency: e.FFMPEG_CONCURRENCY,
    workDir: path.resolve(e.WORK_DIR),
    apiSecret: e.API_SECRET,
    workerDispatch:
      e.WORKER_GITHUB_REPO && e.WORKER_GITHUB_TOKEN
        ? {
            repo: e.WORKER_GITHUB_REPO,
            token: e.WORKER_GITHUB_TOKEN,
            workflow: e.WORKER_GITHUB_WORKFLOW,
            ref: e.WORKER_GITHUB_REF,
          }
        : null,
    workerMaxMs: e.WORKER_MAX_MINUTES * 60_000,
    workerStaleMs: e.WORKER_STALE_MINUTES * 60_000,
    workerScan: e.WORKER_SCAN,
    anilistAutolink: e.ANILIST_AUTOLINK,
    // A serverless function has no lifetime for a periodic timer.
    scannerEnabled: serverless ? false : e.SCANNER_ENABLED,
    scanIntervalSeconds: e.SCAN_INTERVAL_SECONDS,
    discoveryPrefixes: parsePrefixes(e.DISCOVERY_PREFIXES),
    ffmpegPath: e.FFMPEG_PATH,
    ffprobePath: e.FFPROBE_PATH,
    hwaccel: e.HWACCEL,
    ffmpegPreset: e.FFMPEG_PRESET,
    videoCrf: e.VIDEO_CRF,
    videoMaxrate: e.VIDEO_MAXRATE ?? null,
    videoBufsize: e.VIDEO_BUFSIZE ?? null,
    audioBitrate: e.AUDIO_BITRATE,
    hlsSegmentDuration: e.HLS_SEGMENT_DURATION,
    ffmpegThreads: e.FFMPEG_THREADS,
    ffmpegTimeoutMs: e.FFMPEG_TIMEOUT_SECONDS * 1000,
    thumbnailWidth: e.THUMBNAIL_WIDTH,
    thumbnailIntervalSeconds: e.THUMBNAIL_INTERVAL_SECONDS,
    defaultAudioLanguage: e.DEFAULT_AUDIO_LANGUAGE.toLowerCase(),
    defaultSubtitleLanguage: e.DEFAULT_SUBTITLE_LANGUAGE.toLowerCase(),
    cacheControlPlaylist: e.CACHE_CONTROL_PLAYLIST,
    cacheControlMedia: e.CACHE_CONTROL_MEDIA,
  };
}

export function corsOriginOption(config: AppConfig): string[] | boolean | '*' {
  if (config.corsOrigins === '*') return '*';
  return config.corsOrigins;
}

export function safeConfigSummary(config: AppConfig): Record<string, unknown> {
  return {
    nodeEnv: config.nodeEnv,
    storageDriver: config.storageDriver,
    queueDriver: config.queueDriver,
    serverless: config.serverless,
    cdnBaseUrl: config.cdnBaseUrl,
    ffmpegConcurrency: config.ffmpegConcurrency,
    scannerEnabled: config.scannerEnabled,
    scanIntervalSeconds: config.scanIntervalSeconds,
  };
}
