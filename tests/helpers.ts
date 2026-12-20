import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { FastifyInstance } from 'fastify';
import type { Logger } from 'pino';
import { buildApp } from '../src/app';
import { loadConfig, type AppConfig } from '../src/config/env';
import { createSilentLogger } from '../src/config/logger';
import { InlineJobQueue } from '../src/jobs/inline-queue';
import { EpisodeProcessor } from '../src/jobs/processor';
import { JobScheduler } from '../src/jobs/scheduler';
import { createWorkerDispatcher, type WorkerDispatcher } from '../src/jobs/worker-dispatch';
import { AniListLinker } from '../src/modules/discovery/anilist';
import { HealthService } from '../src/modules/admin/health-service';
import { DiscoveryScanner } from '../src/modules/discovery/scanner';
import { PlaybackService } from '../src/modules/playback/playback-service';
import { LocalObjectStorage } from '../src/modules/storage/local-storage';
import { InMemoryRepository } from '../src/repositories/memory-repository';
import { runCommand } from '../src/utils/process';

export interface TestContext {
  root: string;
  config: AppConfig;
  logger: Logger;
  repository: InMemoryRepository;
  storage: LocalObjectStorage;
  queue: InlineJobQueue;
  processor: EpisodeProcessor;
  scheduler: JobScheduler;
  scanner: DiscoveryScanner;
  playback: PlaybackService;
  health: HealthService;
  dispatcher: WorkerDispatcher;
  linker: AniListLinker;
  app: FastifyInstance;
  apiBase: string;
  close(): Promise<void>;
}

export const TEST_API_SECRET = 'kowaii-test-secret-0123456789abcdef';

export function testEnv(localStorageDir: string, workDir: string, overrides: Record<string, string> = {}): NodeJS.ProcessEnv {
  return {
    ...process.env,
    NODE_ENV: 'test',
    PORT: '3000',
    LOG_LEVEL: 'silent',
    STORAGE_DRIVER: 'local',
    LOCAL_STORAGE_DIR: localStorageDir,
    WORK_DIR: workDir,
    QUEUE_DRIVER: 'inline',
    DATABASE_URL: 'postgresql://kowaii:kowaii@127.0.0.1:5432/kowaii_test',
    REDIS_URL: '',
    API_SECRET: TEST_API_SECRET,
    SCANNER_ENABLED: 'false',
    SCAN_INTERVAL_SECONDS: '3600',
    DISCOVERY_PREFIXES: 'anime/,uploads/',
    CDN_BASE_URL: 'http://127.0.0.1:1/cdn',
    FFMPEG_PATH: process.env.FFMPEG_PATH ?? 'ffmpeg',
    FFPROBE_PATH: process.env.FFPROBE_PATH ?? 'ffprobe',
    HWACCEL: 'none',
    FFMPEG_PRESET: 'ultrafast',
    VIDEO_CRF: '30',
    HLS_SEGMENT_DURATION: '2',
    THUMBNAIL_INTERVAL_SECONDS: '2',
    THUMBNAIL_WIDTH: '320',
    JOB_ATTEMPTS: '1',
    JOB_BACKOFF_MS: '0',
    FFMPEG_CONCURRENCY: '1',
    PUBLIC_RATE_LIMIT_MAX: '10000',
    ...overrides,
  };
}

export async function createTestContext(
  options: { listen?: boolean; envOverrides?: Record<string, string> } = {},
): Promise<TestContext> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'kowaii-test-'));
  const localStorageDir = path.join(root, 'r2');
  const workDir = path.join(root, 'work');
  await fs.mkdir(localStorageDir, { recursive: true });
  await fs.mkdir(workDir, { recursive: true });
  const config = loadConfig(testEnv(localStorageDir, workDir, options.envOverrides));
  const logger = createSilentLogger();
  const repository = new InMemoryRepository();
  const storage = new LocalObjectStorage(localStorageDir);
  await storage.init();
  const processor = new EpisodeProcessor(repository, storage, config, logger);
  const queue = new InlineJobQueue((jobId, episodeId, attempt) => processor.run(jobId, episodeId, attempt), {
    concurrency: 1,
    maxAttempts: config.jobAttempts,
    backoffMs: 0,
  });
  const scheduler = new JobScheduler(repository, queue, config, logger);
  const scanner = new DiscoveryScanner(repository, storage, scheduler, config, logger);
  const playback = new PlaybackService(repository, config);
  const health = new HealthService(repository, storage, queue, scanner, config);
  const dispatcher = createWorkerDispatcher(config, logger);
  const linker = new AniListLinker(repository, logger, async () => new Response('{}', { status: 503 }));
  const app = await buildApp({
    config,
    logger,
    repository,
    storage,
    queue,
    scheduler,
    scanner,
    playback,
    health,
    dispatcher,
    linker,
  });
  let apiBase = '';
  if (options.listen !== false) {
    await app.listen({ port: 0, host: '127.0.0.1' });
    const address = app.server.address() as AddressInfo | null;
    if (!address) throw new Error('Test server did not expose an address');
    apiBase = `http://127.0.0.1:${address.port}`;
    config.cdnBaseUrl = `${apiBase}/cdn`;
  }
  return {
    root,
    config,
    logger,
    repository,
    storage,
    queue,
    processor,
    scheduler,
    scanner,
    playback,
    health,
    dispatcher,
    linker,
    app,
    apiBase,
    async close() {
      await app.close();
      await queue.close();
      await fs.rm(root, { recursive: true, force: true });
    },
  };
}

const SRT = `1
00:00:00,300 --> 00:00:01,500
English subtitle one.

2
00:00:02,000 --> 00:00:03,500
English subtitle two.
`;

const ASS = `[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,42,&H00FFFFFF,&H000000FF,&H00000000,&H64000000,0,0,0,0,100,100,0,0,1,2,1,2,20,20,24,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.50,0:00:02.00,Default,,0,0,0,,{\\an8}Japanese subtitle from ASS
`;

export interface SampleOptions {
  width?: number;
  height?: number;
  durationSeconds?: number;
  audioTracks?: number;
  subtitleTracks?: boolean;
}

export async function generateSampleMkv(filePath: string, options: SampleOptions = {}): Promise<void> {
  const width = options.width ?? 1280;
  const height = options.height ?? 720;
  const duration = options.durationSeconds ?? 4;
  const audioTracks = options.audioTracks ?? 2;
  const subtitleTracks = options.subtitleTracks ?? true;
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'kowaii-fixture-'));
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const enPath = path.join(temp, 'en.srt');
    const jaPath = path.join(temp, 'ja.ass');
    await fs.writeFile(enPath, SRT, 'utf8');
    await fs.writeFile(jaPath, ASS, 'utf8');
    const args = [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      `testsrc2=size=${width}x${height}:rate=24:duration=${duration}`,
    ];
    for (let index = 0; index < audioTracks; index += 1) {
      args.push('-f', 'lavfi', '-i', `sine=frequency=${440 + index * 220}:sample_rate=48000:duration=${duration}`);
    }
    if (subtitleTracks) {
      args.push('-i', enPath, '-i', jaPath);
    }
    args.push('-map', '0:v:0');
    for (let index = 0; index < audioTracks; index += 1) args.push('-map', `${index + 1}:a:0`);
    if (subtitleTracks) {
      args.push('-map', `${audioTracks + 1}:s:0`, '-map', `${audioTracks + 2}:s:0`);
    }
    args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p');
    args.push('-c:a', 'aac', '-b:a', '96k');
    if (subtitleTracks) args.push('-c:s', 'copy');
    for (let index = 0; index < audioTracks; index += 1) {
      args.push(
        `-metadata:s:a:${index}`,
        `language=${index === 0 ? 'jpn' : 'eng'}`,
        `-metadata:s:a:${index}`,
        `title=${index === 0 ? 'Japanese' : 'English'}`,
      );
    }
    if (subtitleTracks) {
      args.push(
        '-metadata:s:s:0',
        'language=eng',
        '-metadata:s:s:0',
        'title=English',
        '-metadata:s:s:1',
        'language=jpn',
        '-metadata:s:s:1',
        'title=Japanese',
      );
    }
    args.push(filePath);
    await runCommand(process.env.FFMPEG_PATH ?? 'ffmpeg', args, { timeoutMs: 120_000 });
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
}