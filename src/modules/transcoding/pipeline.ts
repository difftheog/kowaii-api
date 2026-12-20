import fs from 'node:fs/promises';
import path from 'node:path';
import type { AppConfig } from '../../config/env';
import type {
  AudioTrack,
  JobLogLevel,
  Rendition,
  SourceAsset,
  SubtitleTrack,
  TransitionalStatus,
  UnsupportedSubtitle,
} from '../../domain/types';
import { assertSafeInternalId, assertSafeJobId } from '../../utils/ids';
import { errorMessage } from '../../utils/errors';
import { runCommand } from '../../utils/process';
import { normalizeLanguageCode, languageDisplayName, makeUniqueLabel, sanitizeLabel } from '../subtitles/languages';
import {
  buildProcessedPrefix,
  buildStagingPrefix,
  contentTypeForPath,
  safeJoin,
  validateRelativeOutputKey,
} from '../storage/keys';
import type { ObjectStorage } from '../storage/types';
import {
  buildVideoEncodeArgs,
  detectEncoder,
  formatVttTimestamp,
  h264CodecString,
  type EncoderSelection,
} from './encoders';
import {
  FfprobeRunner,
  summarizeProbe,
  type MediaInfo,
  type ProbeRunner,
  type RawProbeResult,
} from './ffprobe';
import {
  audioPlaylistUri,
  buildMasterPlaylist,
  estimateBandwidthBps,
  normalizeMediaPlaylist,
  parseBitrateToBps,
  validateMasterPlaylistFile,
  validateMediaPlaylistFile,
  validateWebVtt,
  videoPlaylistUri,
  type MediaPlaylistSummary,
} from './hls';
import { selectQualityProfiles, type QualityProfile } from './profiles';

const TEXT_SUBTITLE_CODECS = new Set(['subrip', 'srt', 'ass', 'ssa', 'mov_text', 'webvtt', 'text']);
const BITMAP_SUBTITLE_CODECS = new Set([
  'hdmv_pgs_subtitle',
  'dvd_subtitle',
  'dvb_subtitle',
  'xsub',
  'dvb_teletext',
]);
const ORIGINAL_SUBTITLE_EXTENSIONS: Record<string, string> = {
  subrip: 'srt',
  srt: 'srt',
  ass: 'ass',
  ssa: 'ssa',
  webvtt: 'vtt',
};
const UPLOADABLE_EXTENSIONS = new Set(['.m3u8', '.ts', '.m4s', '.jpg', '.jpeg', '.png', '.vtt', '.srt', '.ass', '.ssa']);

export interface PipelineHooks {
  onStatus(status: TransitionalStatus, message: string): Promise<void> | void;
  onLog(level: JobLogLevel, message: string, details?: Record<string, unknown>): Promise<void> | void;
}

export interface PipelineInput {
  jobId: string;
  episodeId: string;
  animeId: string;
  source: SourceAsset;
  hooks: PipelineHooks;
}

export interface PipelineResult {
  durationSeconds: number;
  width: number;
  height: number;
  qualities: Rendition[];
  audioTracks: AudioTrack[];
  subtitleTracks: SubtitleTrack[];
  unsupportedSubtitles: UnsupportedSubtitle[];
  hlsPrefix: string;
  hlsMasterKey: string;
  posterKey: string | null;
  storyboardKey: string | null;
}

interface ManifestEntry {
  relativeKey: string;
  absolutePath: string;
  size: number;
  contentType: string;
  cacheControl: string;
}

interface CachedRendition {
  width: number;
  height: number;
  codecs: string;
  summary: MediaPlaylistSummary;
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8')) as T;
  } catch {
    return null;
  }
}

async function writeJsonFile(filePath: string, value: unknown): Promise<void> {
  await fs.writeFile(filePath, JSON.stringify(value), 'utf8');
}

async function listFilesRecursive(dir: string, prefix = ''): Promise<Array<{ relativeKey: string; absolutePath: string; size: number }>> {
  const results: Array<{ relativeKey: string; absolutePath: string; size: number }> = [];
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return results;
    throw error;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const absolutePath = path.join(dir, entry.name);
    const relativeKey = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      results.push(...(await listFilesRecursive(absolutePath, relativeKey)));
    } else if (entry.isFile()) {
      const stat = await fs.stat(absolutePath);
      results.push({ relativeKey, absolutePath, size: stat.size });
    }
  }
  return results;
}

function isJpegFile(buffer: Buffer): boolean {
  return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

/**
 * The complete media pipeline: download -> probe -> transcode qualities ->
 * audio renditions -> subtitles -> thumbnails -> validate -> upload staging ->
 * publish -> cleanup. Every stage writes resumable artifacts into the job's
 * work directory, so BullMQ retries reuse completed work.
 */
export class MediaPipeline {
  private readonly probeRunner: ProbeRunner;
  private encoderPromise: Promise<EncoderSelection> | null = null;

  constructor(
    private readonly config: AppConfig,
    private readonly storage: ObjectStorage,
    options: { probeRunner?: ProbeRunner } = {},
  ) {
    this.probeRunner = options.probeRunner ?? new FfprobeRunner(config.ffprobePath, config.ffmpegTimeoutMs);
  }

  getWorkRoot(jobId: string): string {
    assertSafeJobId(jobId);
    return path.join(this.config.workDir, 'jobs', jobId);
  }

  private async getEncoder(hooks: PipelineHooks): Promise<EncoderSelection> {
    if (!this.encoderPromise) {
      this.encoderPromise = detectEncoder(
        {
          ffmpegPath: this.config.ffmpegPath,
          hwaccel: this.config.hwaccel,
          ffmpegTimeoutMs: this.config.ffmpegTimeoutMs,
        },
        (warning) => {
          void hooks.onLog('warn', warning);
        },
      );
    }
    return this.encoderPromise;
  }

  async cleanup(jobId: string): Promise<void> {
    const workRoot = this.getWorkRoot(jobId);
    await fs.rm(workRoot, { recursive: true, force: true });
    await this.storage.deletePrefix(`${buildStagingPrefix(jobId)}/`);
  }

  private ffmpegArgs(): string[] {
    return ['-hide_banner', '-nostdin', '-y'];
  }

  async run(input: PipelineInput): Promise<PipelineResult> {
    const { jobId, episodeId, animeId, source, hooks } = input;
    assertSafeJobId(jobId);
    assertSafeInternalId(episodeId, 'episode id');
    assertSafeInternalId(animeId, 'anime id');
    const workRoot = this.getWorkRoot(jobId);
    const hlsDir = path.join(workRoot, 'hls');
    const stagingPrefix = buildStagingPrefix(jobId);
    const finalPrefix = buildProcessedPrefix(animeId, episodeId);
    await fs.mkdir(workRoot, { recursive: true, mode: 0o700 });
    await fs.chmod(workRoot, 0o700).catch(() => undefined);
    await fs.mkdir(hlsDir, { recursive: true });

    const sourcePath = path.join(workRoot, `source.${source.extension}`);
    const downloadMarker = path.join(workRoot, 'download.ok');
    const probeCachePath = path.join(workRoot, 'probe.json');

    // 1. Download (resumable within the same job work directory).
    await hooks.onStatus('downloading', 'Downloading original object from storage');
    const downloadCached =
      (await exists(sourcePath)) &&
      (await readJsonFile<{ fingerprint: string; size: number }>(downloadMarker))?.fingerprint === source.fingerprint;
    if (downloadCached) {
      await hooks.onLog('info', 'Reusing previously downloaded source from job work directory');
    } else {
      await fs.rm(sourcePath, { force: true });
      await fs.rm(`${sourcePath}.part`, { force: true });
      await fs.rm(downloadMarker, { force: true });
      const downloaded = await this.storage.downloadToFile(source.objectKey, sourcePath);
      if (source.size > 0 && downloaded.size !== source.size) {
        throw new Error(`Downloaded size ${downloaded.size} does not match R2 size ${source.size}`);
      }
      await writeJsonFile(downloadMarker, { fingerprint: source.fingerprint, size: downloaded.size });
      await hooks.onLog('info', 'Downloaded original object', { bytes: downloaded.size });
    }
    const stat = await fs.stat(sourcePath);
    await fs.chmod(sourcePath, 0o600).catch(() => undefined);

    // 2. Probe.
    await hooks.onStatus('probing', 'Inspecting media streams with FFprobe');
    let mediaInfo: MediaInfo | null = await readJsonFile<MediaInfo>(probeCachePath);
    if (!mediaInfo || !mediaInfo.video || !(mediaInfo.durationSeconds > 0)) {
      const raw = await this.probeRunner.probe(sourcePath);
      mediaInfo = summarizeProbe(raw);
      await writeJsonFile(probeCachePath, mediaInfo);
      await hooks.onLog('info', 'Probed source media', {
        durationSeconds: Number(mediaInfo.durationSeconds.toFixed(3)),
        videoCodec: mediaInfo.video?.codec ?? null,
        resolution: mediaInfo.video ? `${mediaInfo.video.width}x${mediaInfo.video.height}` : null,
        audioStreams: mediaInfo.audio.length,
        subtitleStreams: mediaInfo.subtitles.length,
      });
    } else {
      await hooks.onLog('info', 'Reusing cached FFprobe result');
    }
    if (!mediaInfo.video) throw new Error('Source has no playable video stream (attached pictures are ignored)');
    const video = mediaInfo.video;
    if (!Number.isFinite(mediaInfo.durationSeconds) || mediaInfo.durationSeconds <= 0) {
      throw new Error('Source has an invalid duration');
    }
    if (stat.size === 0) throw new Error('Downloaded source file is empty');

    // 3. Transcode video renditions. Audio is muxed as separate HLS renditions.
    await hooks.onStatus('transcoding', 'Transcoding adaptive HLS renditions');
    const encoder = await this.getEncoder(hooks);
    const profiles = selectQualityProfiles(video.width, video.height);
    const segmentDuration = this.config.hlsSegmentDuration;
    const gop = Math.max(25, Math.round((video.fps > 0 ? video.fps : 25) * segmentDuration));

    const renditionCache = new Map<string, CachedRendition>();
    for (const profile of profiles) {
      const rendition = await this.transcodeVideoProfile({
        sourcePath,
        hlsDir,
        profile,
        videoStreamIndex: video.streamIndex,
        gop,
        encoder,
        hooks,
      });
      renditionCache.set(profile.name, rendition);
    }

    // 4. Audio renditions (one HLS playlist per audio stream).
    const audioTracks: AudioTrack[] = [];
    const audioSummaries = new Map<string, MediaPlaylistSummary>();
    const audioLabels = new Set<string>();
    let defaultAudioAssigned = false;
    const defaultAudioIndex = (() => {
      const match = mediaInfo.audio.findIndex(
        (stream) => normalizeLanguageCode(stream.languageTag) === this.config.defaultAudioLanguage,
      );
      return match >= 0 ? match : 0;
    })();
    const audioDirRoot = path.join(hlsDir, 'audio');
    await fs.rm(audioDirRoot, { recursive: true, force: true });
    await fs.mkdir(audioDirRoot, { recursive: true });

    for (const audio of mediaInfo.audio) {
      const language = normalizeLanguageCode(audio.languageTag);
      const fallbackLabel = languageDisplayName(language, `Audio ${audio.ordinal + 1}`);
      const label = makeUniqueLabel(sanitizeLabel(audio.title, fallbackLabel), audioLabels);
      const trackId = `${language}-${audio.ordinal + 1}`;
      const relativeDir = `audio/${trackId}`;
      const trackDir = safeJoin(hlsDir, relativeDir);
      await fs.mkdir(trackDir, { recursive: true });
      try {
        await runCommand(
          this.config.ffmpegPath,
          [
            ...this.ffmpegArgs(),
            '-i',
            sourcePath,
            '-map',
            `0:${audio.streamIndex}`,
            '-vn',
            '-sn',
            '-dn',
            '-c:a',
            'aac',
            '-profile:a',
            'aac_low',
            '-b:a',
            this.config.audioBitrate,
            '-ac',
            '2',
            '-ar',
            '48000',
            '-f',
            'hls',
            '-hls_time',
            String(segmentDuration),
            '-hls_playlist_type',
            'vod',
            '-hls_segment_type',
            'mpegts',
            '-hls_flags',
            'independent_segments',
            '-hls_segment_filename',
            'segment_%05d.ts',
            'index.m3u8',
          ],
          { cwd: trackDir, timeoutMs: this.config.ffmpegTimeoutMs },
        );
      } catch (error) {
        throw new Error(`Audio rendition ${trackId} failed: ${errorMessage(error)}`);
      }
      await normalizeMediaPlaylist(path.join(trackDir, 'index.m3u8'));
      const summary = await validateMediaPlaylistFile(path.join(trackDir, 'index.m3u8'));
      audioSummaries.set(trackId, summary);
      const isDefault = !defaultAudioAssigned && audio.ordinal === (mediaInfo.audio[defaultAudioIndex]?.ordinal ?? 0);
      if (isDefault) defaultAudioAssigned = true;
      audioTracks.push({
        label,
        language,
        default: isDefault,
        groupId: trackId,
        playlistKey: `${finalPrefix}/${audioPlaylistUri({ groupId: trackId })}`,
        channels: 2,
        sourceStreamIndex: audio.streamIndex,
      });
      await hooks.onLog('info', `Created audio rendition ${trackId}`, { language, label, segments: summary.segmentCount });
    }

    // 5. Subtitles: convert text tracks to WebVTT and log unsupported formats.
    const subtitleResult = await this.processSubtitles({
      sourcePath,
      hlsDir,
      mediaInfo,
      finalPrefix,
    });
    for (const warning of subtitleResult.warnings) {
      await hooks.onLog('warn', warning);
    }
    const subtitleTracks = subtitleResult.tracks;
    const unsupportedSubtitles = subtitleResult.unsupported;

    // 6. Poster and storyboard thumbnails (best effort, failures are logged).
    const thumbnailResult = await this.processThumbnails({
      sourcePath,
      hlsDir,
      video,
      durationSeconds: mediaInfo.durationSeconds,
      finalPrefix,
    });
    for (const warning of thumbnailResult.warnings) {
      await hooks.onLog('warn', warning);
    }

    // 7. Master playlist + validation.
    const maxAudioBandwidth = Math.max(0, ...[...audioSummaries.values()].map((summary) => estimateBandwidthBps(summary.totalBytes, summary.durationSeconds)));
    const qualities: Rendition[] = [];
    for (const profile of profiles) {
      const cached = renditionCache.get(profile.name);
      if (!cached) throw new Error(`Missing rendition result for ${profile.name}`);
      const variantBandwidth = estimateBandwidthBps(cached.summary.totalBytes, cached.summary.durationSeconds) + maxAudioBandwidth;
      qualities.push({
        quality: profile.name,
        width: cached.width,
        height: cached.height,
        bandwidth: variantBandwidth,
        codecs: audioTracks.length > 0 ? `${cached.codecs},mp4a.40.2` : cached.codecs,
        playlistKey: `${finalPrefix}/${videoPlaylistUri(profile.name)}`,
      });
    }
    const masterContent = buildMasterPlaylist({
      renditions: qualities.map((rendition) => ({
        quality: rendition.quality,
        width: rendition.width,
        height: rendition.height,
        bandwidth: rendition.bandwidth,
        codecs: rendition.codecs,
        playlistUri: videoPlaylistUri(rendition.quality),
      })),
      audio: audioTracks.map((track) => ({
        id: track.groupId,
        label: track.label,
        language: track.language,
        default: track.default,
        channels: track.channels,
        playlistUri: audioPlaylistUri(track),
      })),
    });
    const masterPath = path.join(hlsDir, 'master.m3u8');
    await fs.writeFile(masterPath, masterContent, 'utf8');
    await validateMasterPlaylistFile(masterPath);
    await hooks.onLog('info', 'Validated master and media playlists', {
      qualities: qualities.map((rendition) => rendition.quality),
      audioRenditions: audioTracks.length,
      subtitles: subtitleTracks.length,
    });

    // 8. Build upload manifest and verify every referenced local file is present.
    const files = await listFilesRecursive(hlsDir);
    const manifest: ManifestEntry[] = [];
    for (const file of files) {
      if (file.size <= 0) throw new Error(`Generated output file is empty: ${file.relativeKey}`);
      const relCheck = validateRelativeOutputKey(file.relativeKey);
      if (!relCheck.ok) throw new Error(`Generated output key is unsafe: ${file.relativeKey}`);
      const ext = path.extname(file.relativeKey).toLowerCase();
      if (!UPLOADABLE_EXTENSIONS.has(ext)) continue;
      manifest.push({
        relativeKey: file.relativeKey,
        absolutePath: file.absolutePath,
        size: file.size,
        contentType: contentTypeForPath(file.relativeKey),
        cacheControl: ext === '.m3u8' || ext === '.vtt' ? this.config.cacheControlPlaylist : this.config.cacheControlMedia,
      });
    }
    manifest.sort((a, b) => {
      if (a.relativeKey === 'master.m3u8') return 1;
      if (b.relativeKey === 'master.m3u8') return -1;
      return a.relativeKey.localeCompare(b.relativeKey);
    });
    if (!manifest.some((entry) => entry.relativeKey === 'master.m3u8')) {
      throw new Error('Generated manifest does not contain master.m3u8');
    }
    const manifestKeys = new Set(manifest.map((entry) => entry.relativeKey));
    for (const required of [
      ...qualities.map((rendition) => `${rendition.quality}/index.m3u8`),
      ...audioTracks.map((track) => `audio/${track.groupId}/index.m3u8`),
      ...subtitleTracks.map((track) => track.vttKey.slice(finalPrefix.length + 1)),
    ]) {
      if (!manifestKeys.has(required)) throw new Error(`Generated manifest is missing referenced file ${required}`);
    }

    // 9. Upload to staging. Existing same-size staging objects are reused on retry.
    await hooks.onStatus('uploading', 'Uploading processed HLS files to staging storage');
    let uploaded = 0;
    let reused = 0;
    for (const entry of manifest) {
      const stagingKey = `${stagingPrefix}/${entry.relativeKey}`;
      const existing = await this.storage.headObject(stagingKey);
      if (existing && existing.size === entry.size) {
        reused += 1;
        continue;
      }
      await this.storage.uploadFile(stagingKey, entry.absolutePath, {
        contentType: entry.contentType,
        cacheControl: entry.cacheControl,
      });
      uploaded += 1;
    }
    const stagedMaster = await this.storage.headObject(`${stagingPrefix}/master.m3u8`);
    const localMasterSize = manifest.find((entry) => entry.relativeKey === 'master.m3u8')?.size;
    if (!stagedMaster || stagedMaster.size !== localMasterSize) {
      throw new Error('Staged master.m3u8 failed verification');
    }
    await hooks.onLog('info', 'Uploaded staging output', { files: manifest.length, uploaded, reused });

    // 10. Publish atomically-ish: copy all renditions first, master last, then prune stale files.
    const existingFinal = await this.storage.listObjects(`${finalPrefix}/`);
    for (const entry of manifest) {
      if (entry.relativeKey === 'master.m3u8') continue;
      await this.storage.copyObject(`${stagingPrefix}/${entry.relativeKey}`, `${finalPrefix}/${entry.relativeKey}`, {
        contentType: entry.contentType,
        cacheControl: entry.cacheControl,
      });
    }
    const masterEntry = manifest.find((entry) => entry.relativeKey === 'master.m3u8');
    if (!masterEntry) throw new Error('Missing master manifest entry');
    await this.storage.copyObject(`${stagingPrefix}/master.m3u8`, `${finalPrefix}/master.m3u8`, {
      contentType: masterEntry.contentType,
      cacheControl: masterEntry.cacheControl,
    });
    const finalMaster = await this.storage.headObject(`${finalPrefix}/master.m3u8`);
    if (!finalMaster || finalMaster.size !== masterEntry.size) {
      throw new Error('Published master.m3u8 failed verification');
    }
    const desiredFinalKeys = new Set(manifest.map((entry) => `${finalPrefix}/${entry.relativeKey}`));
    let pruned = 0;
    for (const object of existingFinal) {
      if (!desiredFinalKeys.has(object.key)) {
        await this.storage.deleteObject(object.key);
        pruned += 1;
      }
    }
    await hooks.onLog('info', 'Published processed output', {
      prefix: finalPrefix,
      files: manifest.length,
      prunedStaleFiles: pruned,
    });

    await this.cleanup(jobId).catch(async (error) => {
      await hooks.onLog('warn', `Post-publish cleanup failed: ${errorMessage(error)}`);
    });

    return {
      durationSeconds: mediaInfo.durationSeconds,
      width: video.width,
      height: video.height,
      qualities,
      audioTracks,
      subtitleTracks,
      unsupportedSubtitles,
      hlsPrefix: finalPrefix,
      hlsMasterKey: `${finalPrefix}/master.m3u8`,
      posterKey: thumbnailResult.posterKey,
      storyboardKey: thumbnailResult.storyboardKey,
    };
  }

  private async transcodeVideoProfile(args: {
    sourcePath: string;
    hlsDir: string;
    profile: QualityProfile;
    videoStreamIndex: number;
    gop: number;
    encoder: EncoderSelection;
    hooks: PipelineHooks;
  }): Promise<CachedRendition> {
    const { sourcePath, hlsDir, profile, videoStreamIndex, gop, encoder, hooks } = args;
    const relativeDir = profile.name;
    const dir = safeJoin(hlsDir, relativeDir);
    const playlistPath = path.join(dir, 'index.m3u8');
    const markerPath = path.join(dir, '.done.json');
    const cached = await readJsonFile<CachedRendition>(markerPath);
    if (cached && (await exists(playlistPath))) {
      try {
        const summary = await validateMediaPlaylistFile(playlistPath);
        await hooks.onLog('info', `Reusing completed ${profile.name} rendition`);
        return { ...cached, summary };
      } catch {
        // Invalid cached rendition: rebuild it below.
      }
    }

    await fs.rm(dir, { recursive: true, force: true });
    await fs.mkdir(dir, { recursive: true });
    const encodeArgs = buildVideoEncodeArgs(encoder.kind, {
      height: profile.height,
      crf: this.config.videoCrf,
      preset: this.config.ffmpegPreset,
      maxrate: this.config.videoMaxrate,
      bufsize: this.config.videoBufsize,
    });
    const segmentDuration = this.config.hlsSegmentDuration;
    const ffmpegArgs = [
      ...this.ffmpegArgs(),
      ...encodeArgs.inputArgs,
      '-i',
      sourcePath,
      '-map',
      `0:${videoStreamIndex}`,
      '-an',
      '-sn',
      '-dn',
      ...encodeArgs.filterArgs,
      ...encodeArgs.codecArgs,
      ...(this.config.ffmpegThreads > 0 ? ['-threads', String(this.config.ffmpegThreads)] : []),
      '-g',
      String(gop),
      '-keyint_min',
      String(gop),
      '-sc_threshold',
      '0',
      '-force_key_frames',
      `expr:gte(t,n_forced*${segmentDuration})`,
      '-f',
      'hls',
      '-hls_time',
      String(segmentDuration),
      '-hls_playlist_type',
      'vod',
      '-hls_segment_type',
      'mpegts',
      '-hls_flags',
      'independent_segments',
      '-hls_segment_filename',
      'segment_%05d.ts',
      'index.m3u8',
    ];
    await hooks.onLog('info', `Transcoding ${profile.name}`, { encoder: encoder.name, height: profile.height });
    try {
      await runCommand(this.config.ffmpegPath, ffmpegArgs, {
        cwd: dir,
        timeoutMs: this.config.ffmpegTimeoutMs,
        maxStderrChars: 32 * 1024,
      });
    } catch (error) {
      await fs.rm(dir, { recursive: true, force: true });
      throw new Error(`FFmpeg failed for ${profile.name}: ${errorMessage(error)}`);
    }
    await normalizeMediaPlaylist(playlistPath);
    let summary: MediaPlaylistSummary;
    try {
      summary = await validateMediaPlaylistFile(playlistPath);
    } catch (error) {
      await fs.rm(dir, { recursive: true, force: true });
      throw new Error(`Generated ${profile.name} playlist is invalid: ${errorMessage(error)}`);
    }
    const firstSegment = summary.segments[0];
    if (!firstSegment) throw new Error(`Generated ${profile.name} rendition has no segments`);
    const raw = await this.probeRunner.probe(path.join(dir, firstSegment));
    const outputStream = raw.streams.find((stream) => stream.codec_type === 'video');
    if (!outputStream || outputStream.codec_name !== 'h264' || !outputStream.width || !outputStream.height) {
      await fs.rm(dir, { recursive: true, force: true });
      throw new Error(`Generated ${profile.name} segment is not H.264 video`);
    }
    const result: CachedRendition = {
      width: outputStream.width,
      height: outputStream.height,
      codecs: h264CodecString(outputStream),
      summary,
    };
    await writeJsonFile(markerPath, result);
    await hooks.onLog('info', `Completed ${profile.name} rendition`, {
      width: result.width,
      height: result.height,
      codecs: result.codecs,
      segments: summary.segmentCount,
      bitrateKbps: Math.round(estimateBandwidthBps(summary.totalBytes, summary.durationSeconds) / 1000),
    });
    return result;
  }

  private async processSubtitles(args: {
    sourcePath: string;
    hlsDir: string;
    mediaInfo: MediaInfo;
    finalPrefix: string;
  }): Promise<{ tracks: SubtitleTrack[]; unsupported: UnsupportedSubtitle[]; warnings: string[] }> {
    const { sourcePath, hlsDir, mediaInfo, finalPrefix } = args;
    const subtitleDir = path.join(hlsDir, 'subtitles');
    const originalDir = path.join(subtitleDir, 'original');
    await fs.rm(subtitleDir, { recursive: true, force: true });
    await fs.mkdir(originalDir, { recursive: true });

    const tracks: SubtitleTrack[] = [];
    const unsupported: UnsupportedSubtitle[] = [];
    const warnings: string[] = [];
    const labels = new Set<string>();

    for (const subtitle of mediaInfo.subtitles) {
      const language = normalizeLanguageCode(subtitle.languageTag);
      const fallbackLabel = languageDisplayName(language, 'Undetermined');
      const label = makeUniqueLabel(sanitizeLabel(subtitle.title, fallbackLabel), labels);
      const codec = subtitle.codec.toLowerCase();
      if (!TEXT_SUBTITLE_CODECS.has(codec)) {
        const reason = BITMAP_SUBTITLE_CODECS.has(codec)
          ? `Bitmap subtitle format (${codec}) cannot be converted to WebVTT`
          : `Unsupported subtitle codec (${codec}) cannot be converted to WebVTT`;
        unsupported.push({ label, language, codec, reason, sourceStreamIndex: subtitle.streamIndex });
        warnings.push(`Subtitle stream ${subtitle.streamIndex} (${label}, ${codec}) was not converted: ${reason}`);
        continue;
      }

      const baseName = `${language}-${subtitle.ordinal + 1}`;
      const vttRelative = `subtitles/${baseName}.vtt`;
      const vttAbsolute = safeJoin(hlsDir, vttRelative);
      try {
        await runCommand(
          this.config.ffmpegPath,
          [
            ...this.ffmpegArgs(),
            '-i',
            sourcePath,
            '-map',
            `0:${subtitle.streamIndex}`,
            '-vn',
            '-an',
            '-dn',
            '-c:s',
            'webvtt',
            '-f',
            'webvtt',
            vttRelative,
          ],
          { cwd: hlsDir, timeoutMs: this.config.ffmpegTimeoutMs },
        );
        await validateWebVtt(vttAbsolute);
      } catch (error) {
        await fs.rm(vttAbsolute, { force: true }).catch(() => undefined);
        const reason = `Subtitle conversion failed: ${errorMessage(error)}`;
        unsupported.push({ label, language, codec, reason, sourceStreamIndex: subtitle.streamIndex });
        warnings.push(`Subtitle stream ${subtitle.streamIndex} (${label}, ${codec}) was not converted: ${reason}`);
        continue;
      }

      let originalKey: string | null = null;
      const originalExt = ORIGINAL_SUBTITLE_EXTENSIONS[codec];
      if (originalExt) {
        const originalRelative = `subtitles/original/${baseName}.${originalExt}`;
        const originalAbsolute = safeJoin(hlsDir, originalRelative);
        try {
          await runCommand(
            this.config.ffmpegPath,
            [
              ...this.ffmpegArgs(),
              '-i',
              sourcePath,
              '-map',
              `0:${subtitle.streamIndex}`,
              '-vn',
              '-an',
              '-dn',
              '-c:s',
              'copy',
              originalRelative,
            ],
            { cwd: hlsDir, timeoutMs: this.config.ffmpegTimeoutMs },
          );
          const stat = await fs.stat(originalAbsolute);
          if (stat.isFile() && stat.size > 0) originalKey = `${finalPrefix}/${originalRelative}`;
        } catch (error) {
          warnings.push(`Original subtitle ${baseName}.${originalExt} could not be preserved: ${errorMessage(error)}`);
        }
      }

      tracks.push({
        label,
        language,
        default: false,
        kind: 'captions',
        vttKey: `${finalPrefix}/${vttRelative}`,
        originalKey,
        sourceCodec: codec,
        sourceStreamIndex: subtitle.streamIndex,
        styling: 'plain',
      });
    }

    const defaultIndex = (() => {
      const match = tracks.findIndex((track) => track.language === this.config.defaultSubtitleLanguage);
      return match >= 0 ? match : 0;
    })();
    tracks.forEach((track, index) => {
      track.default = index === defaultIndex;
    });
    return { tracks, unsupported, warnings };
  }

  private async processThumbnails(args: {
    sourcePath: string;
    hlsDir: string;
    video: NonNullable<MediaInfo['video']>;
    durationSeconds: number;
    finalPrefix: string;
  }): Promise<{ posterKey: string | null; storyboardKey: string | null; warnings: string[] }> {
    const { sourcePath, hlsDir, video, durationSeconds, finalPrefix } = args;
    const thumbDir = path.join(hlsDir, 'thumbnails');
    await fs.rm(thumbDir, { recursive: true, force: true });
    await fs.mkdir(thumbDir, { recursive: true });
    const warnings: string[] = [];
    let posterKey: string | null = null;
    let storyboardKey: string | null = null;

    // Poster: try a representative frame, then fall back to the first frame.
    const posterWidth = Math.min(1280, Math.max(640, this.config.thumbnailWidth * 3));
    const seekTime = Math.min(10, Math.max(0, durationSeconds * 0.1));
    for (const attemptTime of seekTime > 0 ? [seekTime, 0] : [0]) {
      try {
        await runCommand(
          this.config.ffmpegPath,
          [
            ...this.ffmpegArgs(),
            '-ss',
            attemptTime.toFixed(3),
            '-i',
            sourcePath,
            '-map',
            `0:${video.streamIndex}`,
            '-frames:v',
            '1',
            '-vf',
            `scale=${posterWidth}:-2:flags=lanczos`,
            '-q:v',
            '3',
            'poster.jpg',
          ],
          { cwd: thumbDir, timeoutMs: Math.min(this.config.ffmpegTimeoutMs, 120_000) },
        );
        const posterPath = path.join(thumbDir, 'poster.jpg');
        const data = await fs.readFile(posterPath);
        if (isJpegFile(data)) {
          posterKey = `${finalPrefix}/thumbnails/poster.jpg`;
          break;
        }
      } catch {
        await fs.rm(path.join(thumbDir, 'poster.jpg'), { force: true }).catch(() => undefined);
      }
    }
    if (!posterKey) warnings.push('Poster generation failed; episode will be published without a poster');

    // Storyboard: tiled sprite sheets + WebVTT mapping cues to xywh rectangles.
    try {
      const interval = this.config.thumbnailIntervalSeconds;
      const tileWidth = this.config.thumbnailWidth;
      const tileHeight = Math.max(2, Math.round((tileWidth * video.height) / video.width / 2) * 2);
      const cols = 5;
      const rows = 5;
      const perSprite = cols * rows;
      await runCommand(
        this.config.ffmpegPath,
        [
          ...this.ffmpegArgs(),
          '-i',
          sourcePath,
          '-map',
          `0:${video.streamIndex}`,
          '-an',
          '-sn',
          '-dn',
          '-vf',
          `fps=1/${interval},scale=${tileWidth}:${tileHeight}:flags=lanczos,tile=${cols}x${rows}:padding=0:margin=0`,
          '-q:v',
          '4',
          'sprite_%03d.jpg',
        ],
        { cwd: thumbDir, timeoutMs: Math.min(this.config.ffmpegTimeoutMs, 300_000) },
      );
      let sprites = (await fs.readdir(thumbDir)).filter((name) => /^sprite_\d{3}\.jpg$/.test(name)).sort();
      if (sprites.length === 0) {
        await runCommand(
          this.config.ffmpegPath,
          [
            ...this.ffmpegArgs(),
            '-i',
            sourcePath,
            '-map',
            `0:${video.streamIndex}`,
            '-frames:v',
            '1',
            '-vf',
            `scale=${tileWidth}:${tileHeight}:flags=lanczos`,
            '-q:v',
            '4',
            'sprite_000.jpg',
          ],
          { cwd: thumbDir, timeoutMs: Math.min(this.config.ffmpegTimeoutMs, 120_000) },
        );
        sprites = ['sprite_000.jpg'];
      }
      const frameCount = Math.min(Math.max(1, Math.ceil(durationSeconds / interval)), sprites.length * perSprite);
      const cueLines: string[] = ['WEBVTT', ''];
      for (let index = 0; index < frameCount; index += 1) {
        const start = index * interval;
        const end = Math.min(durationSeconds, (index + 1) * interval);
        if (end <= start) continue;
        const sprite = sprites[Math.floor(index / perSprite)] ?? sprites[0]!;
        const within = index % perSprite;
        const x = (within % cols) * tileWidth;
        const y = Math.floor(within / cols) * tileHeight;
        cueLines.push(`${formatVttTimestamp(start)} --> ${formatVttTimestamp(end)}`);
        cueLines.push(`${sprite}#xywh=${x},${y},${tileWidth},${tileHeight}`);
        cueLines.push('');
      }
      const storyboardPath = path.join(thumbDir, 'storyboard.vtt');
      await fs.writeFile(storyboardPath, `${cueLines.join('\n').trimEnd()}\n`, 'utf8');
      await validateWebVtt(storyboardPath, true);
      storyboardKey = `${finalPrefix}/thumbnails/storyboard.vtt`;
    } catch (error) {
      warnings.push(`Storyboard generation failed: ${errorMessage(error)}`);
      for (const name of await fs.readdir(thumbDir).catch(() => [] as string[])) {
        if (name === 'storyboard.vtt' || /^sprite_\d{3}\.jpg$/.test(name)) {
          await fs.rm(path.join(thumbDir, name), { force: true }).catch(() => undefined);
        }
      }
    }

    return { posterKey, storyboardKey, warnings };
  }
}
