import os from 'node:os';
import type { AppConfig } from '../../config/env';
import type { DiscoveryScanner } from '../discovery/scanner';
import type { ObjectStorage } from '../storage/types';
import type { JobQueue } from '../../jobs/queue';
import type { Repository } from '../../repositories/types';
import { errorMessage } from '../../utils/errors';
import { runCommand } from '../../utils/process';

export const KOWAII_VERSION = '1.0.0';

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | null = null;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
        timer.unref?.();
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

interface CheckResult {
  ok: boolean;
  detail?: string;
}

export interface HealthReport {
  status: 'ok' | 'degraded';
  version: string;
  timestamp: string;
  uptimeSeconds: number;
  checks: {
    database: CheckResult;
    storage: CheckResult;
    queue: CheckResult & { driver: string; counts?: Record<string, number> };
    ffmpeg: CheckResult & { version?: string };
    ffprobe: CheckResult & { version?: string };
  };
  episodes: Record<string, number> | null;
  sources: Record<string, number> | null;
  scanner: {
    enabled: boolean;
    running: boolean;
    intervalSeconds: number;
    lastScan: unknown;
  };
  processing: {
    ffmpegConcurrency: number;
    configuredHwAccel: string;
    configuredVideoPreset: string;
    configuredCrf: number;
    segmentDurationSeconds: number;
  };
  host: { platform: string; release: string; cpus: number };
}

export class HealthService {
  private readonly startedAt = Date.now();
  private ffmpegVersion: string | null = null;
  private ffprobeVersion: string | null = null;

  constructor(
    private readonly repository: Repository,
    private readonly storage: ObjectStorage,
    private readonly queue: JobQueue,
    private readonly scanner: DiscoveryScanner | null,
    private readonly config: AppConfig,
  ) {}

  private async toolVersion(tool: 'ffmpeg' | 'ffprobe'): Promise<CheckResult & { version?: string }> {
    // The serverless API only serves metadata; FFmpeg runs on the worker.
    if (this.config.serverless) return { ok: true, detail: 'not required on the serverless API host' };
    const cached = tool === 'ffmpeg' ? this.ffmpegVersion : this.ffprobeVersion;
    if (cached) return { ok: true, version: cached };
    const executable = tool === 'ffmpeg' ? this.config.ffmpegPath : this.config.ffprobePath;
    try {
      const result = await runCommand(executable, ['-version'], { timeoutMs: 5000, maxStdoutChars: 4096 });
      const firstLine = (result.stdout.split(/\r?\n/)[0] ?? executable).trim().slice(0, 200);
      if (tool === 'ffmpeg') this.ffmpegVersion = firstLine;
      else this.ffprobeVersion = firstLine;
      return { ok: true, version: firstLine };
    } catch (error) {
      return { ok: false, detail: errorMessage(error).slice(0, 300) };
    }
  }

  async check(): Promise<HealthReport> {
    const databasePromise = (async (): Promise<{ check: CheckResult; episodes: Record<string, number> | null; sources: Record<string, number> | null }> => {
      try {
        await withTimeout(this.repository.healthCheck(), 5000, 'database health check');
        const [episodes, sources] = await Promise.all([
          this.repository.countEpisodesByStatus(),
          this.repository.countSourcesByStatus(),
        ]);
        return { check: { ok: true }, episodes, sources };
      } catch (error) {
        return { check: { ok: false, detail: errorMessage(error).slice(0, 300) }, episodes: null, sources: null };
      }
    })();

    const storagePromise = withTimeout(this.storage.healthCheck(), 8000, 'storage health check')
      .then((): CheckResult => ({ ok: true }))
      .catch((error): CheckResult => ({ ok: false, detail: errorMessage(error).slice(0, 300) }));

    const queuePromise = withTimeout(this.queue.getCounts(), 5000, 'queue health check')
      .then((counts): HealthReport['checks']['queue'] => ({ ok: true, driver: this.queue.driver, counts }))
      .catch((error): HealthReport['checks']['queue'] => ({
        ok: false,
        driver: this.queue.driver,
        detail: errorMessage(error).slice(0, 300),
      }));

    const [database, storage, queue, ffmpeg, ffprobe] = await Promise.all([
      databasePromise,
      storagePromise,
      queuePromise,
      this.toolVersion('ffmpeg'),
      this.toolVersion('ffprobe'),
    ]);

    const ok = database.check.ok && storage.ok && queue.ok && ffmpeg.ok && ffprobe.ok;
    return {
      status: ok ? 'ok' : 'degraded',
      version: KOWAII_VERSION,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
      checks: { database: database.check, storage, queue, ffmpeg, ffprobe },
      episodes: database.episodes,
      sources: database.sources,
      scanner: {
        enabled: this.config.scannerEnabled,
        running: this.scanner?.isScanning() ?? false,
        intervalSeconds: this.config.scanIntervalSeconds,
        lastScan: this.scanner?.getLastSummary() ?? null,
      },
      processing: {
        ffmpegConcurrency: this.config.ffmpegConcurrency,
        configuredHwAccel: this.config.hwaccel,
        configuredVideoPreset: this.config.ffmpegPreset,
        configuredCrf: this.config.videoCrf,
        segmentDurationSeconds: this.config.hlsSegmentDuration,
      },
      host: {
        platform: os.platform(),
        release: os.release(),
        cpus: os.cpus().length,
      },
    };
  }
}
