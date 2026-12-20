import { createReadStream } from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import Fastify, {
  type FastifyBaseLogger,
  type FastifyError,
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import type { AppConfig } from './config/env';
import type { Logger } from 'pino';
import { createAdminAuthHook } from './plugins/admin-auth';
import { AppError } from './utils/errors';
import { contentTypeForPath, validateStorageKey } from './modules/storage/keys';
import { LocalObjectStorage } from './modules/storage/local-storage';
import type { ObjectStorage } from './modules/storage/types';
import type { Repository } from './repositories/types';
import type { JobQueue } from './jobs/queue';
import type { JobScheduler } from './jobs/scheduler';
import type { DiscoveryScanner } from './modules/discovery/scanner';
import type { PlaybackService } from './modules/playback/playback-service';
import type { HealthService } from './modules/admin/health-service';
import { KOWAII_VERSION } from './modules/admin/health-service';
import { registerAdminRoutes } from './modules/admin/admin.routes';
import { registerAnimeRoutes } from './modules/anime/anime.routes';
import { registerEmbedRoutes } from './modules/embed/embed.routes';
import { registerEpisodeRoutes } from './modules/episodes/episodes.routes';
import { StaticSite } from './modules/site/static-site';
import type { WorkerDispatcher } from './jobs/worker-dispatch';
import type { AniListLinker } from './modules/discovery/anilist';

export interface AppDependencies {
  config: AppConfig;
  logger: Logger;
  repository: Repository;
  storage: ObjectStorage;
  queue: JobQueue;
  scheduler: JobScheduler;
  scanner: DiscoveryScanner;
  playback: PlaybackService;
  health: HealthService;
  dispatcher: WorkerDispatcher;
  linker: AniListLinker;
  /** Directory with the static site (defaults to ./public); not used when `config.serverless`. */
  publicDir?: string;
}

interface RangeResult {
  start: number;
  end: number;
}

function parseRangeHeader(value: string | undefined, size: number): RangeResult | 'invalid' | null {
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim());
  if (!match) return 'invalid';
  const startText = match[1] ?? '';
  const endText = match[2] ?? '';
  if (!startText && !endText) return 'invalid';
  let start: number;
  let end: number;
  if (!startText) {
    const suffixLength = Number(endText);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return 'invalid';
    start = Math.max(0, size - suffixLength);
    end = size - 1;
  } else {
    start = Number(startText);
    end = endText ? Number(endText) : size - 1;
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) {
    return 'invalid';
  }
  return { start, end: Math.min(end, size - 1) };
}

/**
 * Local-development CDN stand-in. Serves only published processed/ output
 * (never originals or staging objects), with Range support for HLS.js.
 */
function registerLocalCdn(app: FastifyInstance, storage: LocalObjectStorage, config: AppConfig): void {
  app.get('/cdn/*', { config: { rateLimit: false } }, async (request: FastifyRequest, reply: FastifyReply) => {
    const params = request.params as { '*'?: string };
    const wildcard = params['*'] ?? '';
    let key: string;
    try {
      key = wildcard
        .split('/')
        .map((segment) => decodeURIComponent(segment))
        .join('/');
    } catch {
      return reply.code(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Object not found' } });
    }
    if (!key.startsWith('processed/') || key.includes('.staging/') || !validateStorageKey(key).ok) {
      return reply.code(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Object not found' } });
    }
    let filePath: string;
    try {
      filePath = storage.resolveObjectPath(key);
    } catch {
      return reply.code(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Object not found' } });
    }
    let stat;
    try {
      stat = await fsPromises.stat(filePath);
    } catch {
      return reply.code(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Object not found' } });
    }
    if (!stat.isFile()) {
      return reply.code(404).send({ success: false, error: { code: 'NOT_FOUND', message: 'Object not found' } });
    }
    const ext = key.slice(key.lastIndexOf('.')).toLowerCase();
    reply.header('Content-Type', contentTypeForPath(key));
    reply.header('Accept-Ranges', 'bytes');
    reply.header('Cache-Control', ext === '.m3u8' || ext === '.vtt' ? config.cacheControlPlaylist : config.cacheControlMedia);
    reply.header('Access-Control-Allow-Origin', '*');
    reply.header('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges, Content-Type');
    const range = parseRangeHeader(request.headers.range, stat.size);
    if (range === 'invalid') {
      reply.header('Content-Range', `bytes */${stat.size}`);
      return reply.code(416).send();
    }
    if (range) {
      reply.code(206);
      reply.header('Content-Range', `bytes ${range.start}-${range.end}/${stat.size}`);
      reply.header('Content-Length', String(range.end - range.start + 1));
      return reply.send(createReadStream(filePath, { start: range.start, end: range.end }));
    }
    reply.header('Content-Length', String(stat.size));
    return reply.send(createReadStream(filePath));
  });
}

export async function buildApp(deps: AppDependencies): Promise<FastifyInstance> {
  const { config, logger } = deps;
  const app = Fastify({
    loggerInstance: logger as unknown as FastifyBaseLogger,
    trustProxy: config.trustProxy,
    bodyLimit: 64 * 1024,
    requestIdHeader: 'x-request-id',
  });
  // Error/not-found handlers must be installed before encapsulated plugins so
  // every route context inherits the Kowaii error envelope.
  const staticSite = config.serverless
    ? null
    : new StaticSite(path.resolve(deps.publicDir ?? path.join(__dirname, '..', 'public')));
  app.setNotFoundHandler(async (request, reply) => {
    // The static site (landing page + player bundle) is served by Vercel itself when serverless.
    if (staticSite && !request.url.startsWith('/api/') && (await staticSite.tryServe(request, reply))) {
      return reply;
    }
    reply.code(404).send({
      success: false,
      error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' },
    });
  });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (reply.sent) return;
    if (error instanceof AppError) {
      reply.code(error.statusCode).send({
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
      });
      return;
    }
    if (error.validation || error.code === 'FST_ERR_CTP_INVALID_JSON_BODY' || error.code === 'FST_ERR_CTP_BODY_TOO_LARGE') {
      reply.code(error.statusCode && error.statusCode < 500 ? error.statusCode : 400).send({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Invalid request' },
      });
      return;
    }
    if (error.statusCode === 429) {
      reply.code(429).send({
        success: false,
        error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later' },
      });
      return;
    }
    const statusCode = error.statusCode && error.statusCode >= 400 && error.statusCode < 500 ? error.statusCode : 500;
    if (statusCode >= 500) {
      request.log.error({ err: error }, 'Unhandled request error');
      reply.code(500).send({
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
      });
      return;
    }
    reply.code(statusCode).send({
      success: false,
      error: { code: 'REQUEST_ERROR', message: 'Request could not be processed' },
    });
  });

  await app.register(cors, {
    origin: config.corsOrigins === '*' ? '*' : config.corsOrigins,
    methods: ['GET', 'HEAD', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'Range', 'If-None-Match', 'If-Modified-Since'],
    exposedHeaders: ['Content-Length', 'Content-Range', 'Accept-Ranges', 'Content-Type', 'ETag', 'Cache-Control'],
    credentials: false,
    maxAge: 86400,
  });
  await app.register(rateLimit, {
    global: true,
    max: config.publicRateLimitMax,
    timeWindow: config.publicRateLimitWindow,
  });

  app.get('/healthz', { config: { rateLimit: false } }, async () => ({
    status: 'ok',
    service: 'kowaii-video-api',
    version: KOWAII_VERSION,
  }));

  await app.register(
    async (api) => {
      registerAnimeRoutes(api, deps.playback);
      registerEpisodeRoutes(api, deps.playback);
    },
    { prefix: '/api/v1' },
  );

  await app.register(
    async (admin) => {
      admin.addHook('preHandler', createAdminAuthHook(config.apiSecret));
      registerAdminRoutes(admin, {
        scanner: deps.scanner,
        scheduler: deps.scheduler,
        repository: deps.repository,
        health: deps.health,
        dispatcher: deps.dispatcher,
        linker: deps.linker,
      });
    },
    { prefix: '/api/v1/admin' },
  );

  registerEmbedRoutes(app, config, deps.playback);

  if (deps.storage instanceof LocalObjectStorage) {
    registerLocalCdn(app, deps.storage, config);
  }

  return app;
}
