import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import type { AppConfig } from '../../config/env';
import type { Episode, SourceAsset } from '../../domain/types';
import { IN_FLIGHT_JOB_STATUSES } from '../../domain/types';
import { ConflictError, errorMessage } from '../../utils/errors';
import { animeIdFor, episodeIdFor, seasonIdFor, sourceAssetIdFor } from '../../utils/ids';
import type { JobScheduler } from '../../jobs/scheduler';
import type { Repository } from '../../repositories/types';
import { getExtension, isSupportedVideoExtension, validateDiscoveryKey } from '../storage/keys';
import type { ObjectStorage, StoredObjectInfo } from '../storage/types';
import { parseOriginalObjectKey, type ParseResult } from './filename-parser';

export type ScanTrigger = 'startup' | 'scheduled' | 'manual';

export interface ScanSummary {
  scanId: string;
  trigger: ScanTrigger;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  prefixes: string[];
  objectsListed: number;
  videoObjects: number;
  ignoredObjects: number;
  invalidKeys: number;
  discovered: number;
  changed: number;
  unchanged: number;
  queued: number;
  needsReview: number;
  recovered: number;
  deferredChanges: number;
  missing: number;
  errors: number;
}

export interface ScannerOptions {
  onScanComplete?: (summary: ScanSummary) => void | Promise<void>;
}

/**
 * R2 discovery scanner. It is idempotent: source objects are keyed by object
 * key, anime/season/episode ids are deterministic, and unchanged objects are
 * skipped based on ETag + size + last-modified fingerprint.
 */
export class DiscoveryScanner {
  private scanPromise: Promise<ScanSummary> | null = null;
  private startupTimer: NodeJS.Timeout | null = null;
  private intervalTimer: NodeJS.Timeout | null = null;
  private lastSummary: ScanSummary | null = null;

  constructor(
    private readonly repository: Repository,
    private readonly storage: ObjectStorage,
    private readonly scheduler: JobScheduler,
    private readonly config: AppConfig,
    private readonly logger: Logger,
    private readonly options: ScannerOptions = {},
  ) {}

  isScanning(): boolean {
    return this.scanPromise !== null;
  }

  getLastSummary(): ScanSummary | null {
    return this.lastSummary;
  }

  async scan(trigger: ScanTrigger = 'manual'): Promise<ScanSummary> {
    if (this.scanPromise) {
      throw new ConflictError('SCAN_IN_PROGRESS', 'A bucket scan is already running');
    }
    this.scanPromise = this.performScan(trigger).finally(() => {
      this.scanPromise = null;
    });
    return this.scanPromise;
  }

  private async performScan(trigger: ScanTrigger): Promise<ScanSummary> {
    const started = Date.now();
    const startedAt = new Date();
    const scanId = randomUUID();
    const summary: ScanSummary = {
      scanId,
      trigger,
      startedAt: startedAt.toISOString(),
      finishedAt: '',
      durationMs: 0,
      prefixes: this.config.discoveryPrefixes,
      objectsListed: 0,
      videoObjects: 0,
      ignoredObjects: 0,
      invalidKeys: 0,
      discovered: 0,
      changed: 0,
      unchanged: 0,
      queued: 0,
      needsReview: 0,
      recovered: 0,
      deferredChanges: 0,
      missing: 0,
      errors: 0,
    };
    this.logger.info({ scanId, trigger, prefixes: summary.prefixes }, 'R2 discovery scan started');

    const objectsByKey = new Map<string, StoredObjectInfo>();
    let listingFailed = false;
    const listingResults = await Promise.allSettled(
      this.config.discoveryPrefixes.map((prefix) => this.storage.listObjects(prefix)),
    );
    for (let index = 0; index < listingResults.length; index += 1) {
      const result = listingResults[index]!;
      const prefix = this.config.discoveryPrefixes[index]!;
      if (result.status === 'rejected') {
        listingFailed = true;
        summary.errors += 1;
        this.logger.error(
          { scanId, prefix, error: errorMessage(result.reason) },
          'R2 listing failed for discovery prefix',
        );
        continue;
      }
      for (const object of result.value) {
        objectsByKey.set(object.key, object);
      }
    }
    summary.objectsListed = objectsByKey.size;

    for (const object of objectsByKey.values()) {
      const keyCheck = validateDiscoveryKey(object.key, this.config.discoveryPrefixes);
      if (!keyCheck.ok) {
        summary.invalidKeys += 1;
        this.logger.warn({ scanId, objectKey: object.key, reason: keyCheck.reason }, 'Skipping invalid R2 object key');
        continue;
      }
      if (!isSupportedVideoExtension(getExtension(object.key))) {
        summary.ignoredObjects += 1;
        continue;
      }
      summary.videoObjects += 1;

      try {
        await this.processObject(object, scanId, summary);
      } catch (error) {
        summary.errors += 1;
        this.logger.error(
          { scanId, objectKey: object.key, error: errorMessage(error) },
          'Failed to reconcile original video object',
        );
      }
    }

    if (!listingFailed) {
      try {
        summary.missing = await this.repository.markMissingSources(scanId, new Date());
        if (summary.missing > 0) {
          this.logger.warn({ scanId, missing: summary.missing }, 'Original objects missing from R2');
        }
      } catch (error) {
        summary.errors += 1;
        this.logger.error({ scanId, error: errorMessage(error) }, 'Failed to mark missing source objects');
      }
    } else {
      this.logger.warn({ scanId }, 'Skipping missing-object reconciliation because listing was incomplete');
    }

    summary.finishedAt = new Date().toISOString();
    summary.durationMs = Date.now() - started;
    this.lastSummary = summary;
    this.logger.info(summary, 'R2 discovery scan finished');
    try {
      await this.options.onScanComplete?.(summary);
    } catch (error) {
      this.logger.warn({ scanId, error: errorMessage(error) }, 'Scan completion hook failed');
    }
    return summary;
  }

  private fingerprint(object: StoredObjectInfo): string {
    return `${object.etag}|${object.size}|${object.lastModified.toISOString()}`;
  }

  private async processObject(
    object: StoredObjectInfo,
    scanId: string,
    summary: ScanSummary,
  ): Promise<void> {
    const existing = await this.repository.findSourceByKey(object.key);
    const fingerprint = this.fingerprint(object);
    if (!existing) {
      await this.discoverNewObject(object, scanId, fingerprint, summary);
      return;
    }

    if (existing.fingerprint === fingerprint) {
      await this.repository.updateSource(existing.id, {
        lastSeenScanId: scanId,
        lastSeenAt: new Date(),
        missingAt: null,
      });
      summary.unchanged += 1;
      await this.recoverInterruptedEpisode(existing, summary);
      return;
    }

    const linkedEpisode = await this.repository.findEpisodeBySourceAssetId(existing.id);
    if (linkedEpisode && IN_FLIGHT_JOB_STATUSES.includes(linkedEpisode.status)) {
      // Never replace metadata while a worker may be reading the previous version.
      // Keep the old fingerprint so the next scan sees the change after the job settles.
      await this.repository.updateSource(existing.id, {
        lastSeenScanId: scanId,
        lastSeenAt: new Date(),
        missingAt: null,
      });
      summary.deferredChanges += 1;
      // If the in-flight job lost its queue entry, recover it now so the episode
      // cannot remain stuck forever while the fingerprint change is deferred.
      try {
        await this.scheduler.scheduleEpisode(linkedEpisode, 'recovery');
      } catch (error) {
        summary.errors += 1;
        this.logger.error(
          { objectKey: object.key, episodeId: linkedEpisode.id, error: errorMessage(error) },
          'Failed to recover in-flight episode while change is deferred',
        );
      }
      this.logger.warn(
        { objectKey: object.key, episodeId: linkedEpisode.id },
        'Source changed while episode is processing; change deferred to next scan',
      );
      return;
    }

    summary.changed += 1;
    const parsed = parseOriginalObjectKey(object.key, this.config.discoveryPrefixes);
    await this.repository.updateSource(existing.id, {
      etag: object.etag,
      size: object.size,
      lastModified: object.lastModified,
      extension: getExtension(object.key),
      fingerprint,
      lastSeenScanId: scanId,
      lastSeenAt: new Date(),
      missingAt: null,
      parsed: parsed.ok ? parsed.value : null,
      status: parsed.ok ? 'discovered' : 'needs_review',
      reviewReason: parsed.ok ? null : parsed.reason,
    });

    if (linkedEpisode) {
      if (!parsed.ok) {
        await this.repository.updateEpisode(linkedEpisode.id, {
          status: 'needs_review',
          reviewReason: parsed.reason,
          processingError: null,
          completedAt: null,
        });
        summary.needsReview += 1;
        this.logger.warn(
          { objectKey: object.key, episodeId: linkedEpisode.id, reason: parsed.reason },
          'Changed source no longer parses; episode marked needs_review',
        );
        return;
      }
      try {
        await this.scheduler.scheduleEpisode(linkedEpisode, 'source_changed');
        summary.queued += 1;
      } catch (error) {
        summary.errors += 1;
        this.logger.error(
          { objectKey: object.key, episodeId: linkedEpisode.id, error: errorMessage(error) },
          'Failed to enqueue changed source',
        );
      }
      return;
    }

    if (!parsed.ok) {
      summary.needsReview += 1;
      this.logger.warn({ objectKey: object.key, reason: parsed.reason }, 'Ambiguous source object requires review');
      return;
    }
    await this.linkEpisodeForNewSource(existing, parsed, summary);
  }

  private async discoverNewObject(
    object: StoredObjectInfo,
    scanId: string,
    fingerprint: string,
    summary: ScanSummary,
  ): Promise<void> {
    const parsed = parseOriginalObjectKey(object.key, this.config.discoveryPrefixes);
    const created = await this.repository.createSourceIfAbsent({
      id: sourceAssetIdFor(object.key),
      objectKey: object.key,
      etag: object.etag,
      size: object.size,
      lastModified: object.lastModified,
      extension: getExtension(object.key),
      fingerprint,
      status: parsed.ok ? 'discovered' : 'needs_review',
      reviewReason: parsed.ok ? null : parsed.reason,
      parsed: parsed.ok ? parsed.value : null,
      lastSeenScanId: scanId,
    });
    if (!created.created) {
      // Another scanner won the race. Treat it as an existing unchanged object.
      await this.repository.updateSource(created.source.id, {
        lastSeenScanId: scanId,
        lastSeenAt: new Date(),
        missingAt: null,
      });
      summary.unchanged += 1;
      return;
    }
    summary.discovered += 1;

    if (!parsed.ok) {
      summary.needsReview += 1;
      this.logger.warn(
        { objectKey: object.key, reason: parsed.reason, code: parsed.code },
        'Discovered object needs review',
      );
      return;
    }
    await this.linkEpisodeForNewSource(created.source, parsed, summary);
  }

  private async linkEpisodeForNewSource(
    source: SourceAsset,
    parsed: Extract<ParseResult, { ok: true }>,
    summary: ScanSummary,
  ): Promise<void> {
    const anime = await this.repository.createAnimeIfAbsent({
      id: animeIdFor(parsed.value.animeSlug),
      title: parsed.value.animeTitle,
      slug: parsed.value.animeSlug,
    });
    const season = await this.repository.createSeasonIfAbsent({
      id: seasonIdFor(anime.id, parsed.value.seasonNumber),
      animeId: anime.id,
      number: parsed.value.seasonNumber,
    });
    const existingSlot = await this.repository.findEpisodeBySlot(
      anime.id,
      season.id,
      parsed.value.episodeNumber,
    );
    if (existingSlot?.sourceAssetId && existingSlot.sourceAssetId !== source.id) {
      const previousSource = await this.repository.findSourceById(existingSlot.sourceAssetId);
      const previousStillPresent = previousSource
        ? (await this.storage.headObject(previousSource.objectKey)) !== null
        : false;
      if (previousSource && !previousStillPresent) {
        // A renamed/re-uploaded original legitimately supersedes a missing one
        // for the same episode slot. Keep the old row for audit, but relink.
        await this.repository.updateSource(previousSource.id, {
          status: 'needs_review',
          reviewReason: `Superseded by ${source.objectKey}`,
        });
        const relinked = await this.repository.updateEpisode(existingSlot.id, {
          sourceAssetId: source.id,
          status: 'discovered',
          title: parsed.value.episodeTitle,
          processingError: null,
          reviewReason: null,
        });
        try {
          await this.scheduler.scheduleEpisode(relinked, 'source_replaced');
          summary.queued += 1;
          this.logger.info(
            { objectKey: source.objectKey, episodeId: relinked.id, previousObjectKey: previousSource.objectKey },
            'Missing source was replaced by a renamed original',
          );
        } catch (error) {
          summary.errors += 1;
          this.logger.error(
            { objectKey: source.objectKey, episodeId: relinked.id, error: errorMessage(error) },
            'Failed to queue replacement source',
          );
        }
        return;
      }
      const reason = `Duplicate episode mapping: ${anime.title} S${parsed.value.seasonNumber}E${parsed.value.episodeNumber} is already provided by another object`;
      await this.repository.updateSource(source.id, { status: 'needs_review', reviewReason: reason });
      summary.needsReview += 1;
      this.logger.warn({ objectKey: source.objectKey, reason }, 'Duplicate episode mapping requires review');
      return;
    }

    let episode: Episode;
    if (existingSlot) {
      episode =
        existingSlot.sourceAssetId === source.id
          ? existingSlot
          : await this.repository.updateEpisode(existingSlot.id, {
              sourceAssetId: source.id,
              status: 'discovered',
              processingError: null,
              reviewReason: null,
            });
    } else {
      const created = await this.repository.createEpisodeIfAbsent({
        id: episodeIdFor(anime.id, parsed.value.seasonNumber, parsed.value.episodeNumber),
        animeId: anime.id,
        seasonId: season.id,
        episodeNumber: parsed.value.episodeNumber,
        title: parsed.value.episodeTitle,
        sourceAssetId: source.id,
        status: 'discovered',
      });
      if (!created.created && created.episode.sourceAssetId && created.episode.sourceAssetId !== source.id) {
        const reason = `Duplicate episode mapping: ${anime.title} S${parsed.value.seasonNumber}E${parsed.value.episodeNumber} is already provided by another object`;
        await this.repository.updateSource(source.id, { status: 'needs_review', reviewReason: reason });
        summary.needsReview += 1;
        this.logger.warn({ objectKey: source.objectKey, reason }, 'Duplicate episode mapping requires review');
        return;
      }
      episode = created.episode.sourceAssetId === source.id
        ? created.episode
        : await this.repository.updateEpisode(created.episode.id, { sourceAssetId: source.id, status: 'discovered' });
    }

    try {
      await this.scheduler.scheduleEpisode(episode, 'discovered');
      summary.queued += 1;
      this.logger.info(
        {
          objectKey: source.objectKey,
          animeId: anime.id,
          episodeId: episode.id,
          season: parsed.value.seasonNumber,
          episode: parsed.value.episodeNumber,
        },
        'Discovered episode queued for processing',
      );
    } catch (error) {
      summary.errors += 1;
      this.logger.error(
        { objectKey: source.objectKey, episodeId: episode.id, error: errorMessage(error) },
        'Failed to queue discovered episode',
      );
    }
  }

  private async recoverInterruptedEpisode(source: SourceAsset, summary: ScanSummary): Promise<void> {
    const episode = await this.repository.findEpisodeBySourceAssetId(source.id);
    if (!episode) return;
    const enqueueFailure =
      episode.status === 'failed' && (episode.processingError ?? '').startsWith('Could not enqueue processing job');
    if (!IN_FLIGHT_JOB_STATUSES.includes(episode.status) && !enqueueFailure) return;
    try {
      await this.scheduler.scheduleEpisode(episode, 'recovery');
      summary.recovered += 1;
      this.logger.info({ episodeId: episode.id, status: episode.status }, 'Recovered interrupted processing job');
    } catch (error) {
      summary.errors += 1;
      this.logger.error(
        { episodeId: episode.id, error: errorMessage(error) },
        'Failed to recover interrupted processing job',
      );
    }
  }

  start(): void {
    if (!this.config.scannerEnabled || this.startupTimer || this.intervalTimer) return;
    this.startupTimer = setTimeout(() => {
      this.startupTimer = null;
      void this.scan('startup').catch((error) => {
        if (!(error instanceof ConflictError)) {
          this.logger.error({ error: errorMessage(error) }, 'Startup scan failed');
        }
      });
    }, 1500);
    this.startupTimer.unref?.();
    this.intervalTimer = setInterval(() => {
      void this.scan('scheduled').catch((error) => {
        if (!(error instanceof ConflictError)) {
          this.logger.error({ error: errorMessage(error) }, 'Periodic scan failed');
        }
      });
    }, this.config.scanIntervalSeconds * 1000);
    this.intervalTimer.unref?.();
    this.logger.info(
      { intervalSeconds: this.config.scanIntervalSeconds, prefixes: this.config.discoveryPrefixes },
      'Periodic R2 discovery scanner started',
    );
  }

  stop(): void {
    if (this.startupTimer) {
      clearTimeout(this.startupTimer);
      this.startupTimer = null;
    }
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
  }

  async stopAndDrain(): Promise<void> {
    this.stop();
    if (this.scanPromise) {
      await this.scanPromise.catch(() => undefined);
    }
  }
}