import fs from 'node:fs/promises';
import path from 'node:path';
import type { AudioTrack } from '../../domain/types';
import { safeJoin, validateRelativeOutputKey } from '../storage/keys';

export const HLS_PLAYLIST_CONTENT_TYPE = 'application/vnd.apple.mpegurl';

export interface MasterRenditionInput {
  quality: string;
  width: number;
  height: number;
  bandwidth: number;
  codecs: string;
  playlistUri: string;
}

export interface MasterAudioInput {
  id: string;
  label: string;
  language: string;
  default: boolean;
  channels: number;
  playlistUri: string;
}

export interface MasterInput {
  renditions: MasterRenditionInput[];
  audio: MasterAudioInput[];
}

function escapeAttribute(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f"\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function audioPlaylistUri(track: Pick<AudioTrack, 'groupId'>): string {
  return `audio/${track.groupId}/index.m3u8`;
}

export function videoPlaylistUri(quality: string): string {
  return `${quality}/index.m3u8`;
}

export function buildMasterPlaylist(input: MasterInput): string {
  if (input.renditions.length === 0) throw new Error('Cannot build a master playlist without renditions');
  const lines: string[] = ['#EXTM3U', '#EXT-X-VERSION:3', '#EXT-X-INDEPENDENT-SEGMENTS'];
  const hasAudio = input.audio.length > 0;

  for (const audio of input.audio) {
    const attrs = [
      'TYPE=AUDIO',
      'GROUP-ID="audio"',
      `NAME="${escapeAttribute(audio.label)}"`,
      `LANGUAGE="${escapeAttribute(audio.language)}"`,
      `DEFAULT=${audio.default ? 'YES' : 'NO'}`,
      'AUTOSELECT=YES',
      `CHANNELS="${Math.max(1, Math.round(audio.channels))}"`,
      `URI="${audio.playlistUri}"`,
    ];
    lines.push(`#EXT-X-MEDIA:${attrs.join(',')}`);
  }

  for (const rendition of input.renditions) {
    const attrs = [
      `BANDWIDTH=${Math.round(rendition.bandwidth)}`,
      `AVERAGE-BANDWIDTH=${Math.round(rendition.bandwidth)}`,
      `RESOLUTION=${rendition.width}x${rendition.height}`,
      `CODECS="${escapeAttribute(rendition.codecs)}"`,
      ...(hasAudio ? ['AUDIO="audio"'] : []),
    ];
    lines.push(`#EXT-X-STREAM-INF:${attrs.join(',')}`);
    lines.push(rendition.playlistUri);
  }

  return `${lines.join('\n')}\n`;
}

/**
 * Rewrite any absolute/directory segment references produced by FFmpeg into
 * plain basenames. The generated playlist then remains portable under the
 * episode prefix on R2/CDN.
 */
export async function normalizeMediaPlaylist(playlistPath: string): Promise<void> {
  const raw = await fs.readFile(playlistPath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const normalized = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return line.trimEnd();
    const base = path.posix.basename(trimmed.replace(/\\/g, '/'));
    return base;
  });
  await fs.writeFile(playlistPath, `${normalized.join('\n').replace(/\n+$/, '')}\n`, 'utf8');
}

export interface MediaPlaylistSummary {
  durationSeconds: number;
  segmentCount: number;
  totalBytes: number;
  maxSegmentDuration: number;
  targetDuration: number;
  segments: string[];
}

export async function validateMediaPlaylistFile(playlistPath: string): Promise<MediaPlaylistSummary> {
  const content = await fs.readFile(playlistPath, 'utf8');
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines[0] !== '#EXTM3U') throw new Error(`Media playlist ${playlistPath} is missing #EXTM3U`);
  if (lines.some((line) => line.startsWith('#EXT-X-STREAM-INF'))) {
    throw new Error(`Media playlist ${playlistPath} unexpectedly contains a master stream tag`);
  }
  const targetLine = lines.find((line) => line.startsWith('#EXT-X-TARGETDURATION:'));
  if (!targetLine) throw new Error(`Media playlist ${playlistPath} is missing #EXT-X-TARGETDURATION`);
  const targetDuration = Number(targetLine.split(':')[1]);
  if (!Number.isInteger(targetDuration) || targetDuration <= 0) {
    throw new Error(`Media playlist ${playlistPath} has an invalid target duration`);
  }
  if (!lines.includes('#EXT-X-ENDLIST')) {
    throw new Error(`Media playlist ${playlistPath} is not VOD (missing #EXT-X-ENDLIST)`);
  }

  const dir = path.dirname(playlistPath);
  const segments: string[] = [];
  let durationSeconds = 0;
  let totalBytes = 0;
  let maxSegmentDuration = 0;
  let pendingDuration: number | null = null;
  for (const line of lines) {
    if (line.startsWith('#EXTINF:')) {
      const value = Number(line.slice('#EXTINF:'.length).split(',')[0]);
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error(`Media playlist ${playlistPath} has an invalid EXTINF duration`);
      }
      pendingDuration = value;
      continue;
    }
    if (line.startsWith('#')) continue;
    if (pendingDuration === null) {
      throw new Error(`Media playlist ${playlistPath} lists a segment without EXTINF: ${line}`);
    }
    if (/^[a-z][a-z0-9+.-]*:/i.test(line) || line.startsWith('/') || line.includes('..') || line.includes('\\')) {
      throw new Error(`Media playlist ${playlistPath} contains an unsafe segment reference: ${line}`);
    }
    const relCheck = validateRelativeOutputKey(line);
    if (!relCheck.ok || line.includes('/')) {
      throw new Error(`Media playlist ${playlistPath} contains an invalid segment reference: ${line}`);
    }
    const segmentPath = safeJoin(dir, line);
    const stat = await fs.stat(segmentPath);
    if (!stat.isFile() || stat.size <= 0) {
      throw new Error(`Segment ${line} referenced by ${playlistPath} is empty or missing`);
    }
    if (!/\.(ts|m4s|aac)$/i.test(line)) {
      throw new Error(`Segment ${line} referenced by ${playlistPath} has an unexpected extension`);
    }
    segments.push(line);
    durationSeconds += pendingDuration;
    totalBytes += stat.size;
    maxSegmentDuration = Math.max(maxSegmentDuration, pendingDuration);
    pendingDuration = null;
  }
  if (pendingDuration !== null) throw new Error(`Media playlist ${playlistPath} ends with a dangling EXTINF`);
  if (segments.length === 0) throw new Error(`Media playlist ${playlistPath} has no segments`);
  // FFmpeg rounds TARGETDURATION to the nearest integer, so a 2.005 s segment
  // may legitimately appear with TARGETDURATION:2. Allow that rounding while
  // still rejecting materially incorrect declarations.
  if (maxSegmentDuration > targetDuration + 0.5) {
    throw new Error(
      `Media playlist ${playlistPath} target duration ${targetDuration} is smaller than segment ${maxSegmentDuration}`,
    );
  }
  return { durationSeconds, segmentCount: segments.length, totalBytes, maxSegmentDuration, targetDuration, segments };
}

export interface MasterValidationResult {
  variantPlaylists: string[];
  audioPlaylists: string[];
}

export async function validateMasterPlaylistFile(masterPath: string): Promise<MasterValidationResult> {
  const baseDir = path.dirname(masterPath);
  const content = await fs.readFile(masterPath, 'utf8');
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines[0] !== '#EXTM3U') throw new Error('Master playlist is missing #EXTM3U');
  if (!lines.some((line) => line.startsWith('#EXT-X-STREAM-INF:'))) {
    throw new Error('Master playlist has no variants');
  }

  const audioGroups = new Set<string>();
  const audioPlaylists: string[] = [];
  const variantPlaylists: string[] = [];
  for (const line of lines) {
    if (line.startsWith('#EXT-X-MEDIA:')) {
      if (!line.includes('TYPE=AUDIO')) throw new Error(`Unsupported EXT-X-MEDIA type: ${line}`);
      const group = /GROUP-ID="([^"]+)"/.exec(line)?.[1];
      const uri = /URI="([^"]+)"/.exec(line)?.[1];
      if (!group || !uri) throw new Error(`Audio media tag is missing GROUP-ID or URI: ${line}`);
      audioGroups.add(group);
      await validateReference(baseDir, uri, 'audio');
      audioPlaylists.push(uri);
    }
  }

  let expectingVariant = false;
  for (const line of lines) {
    if (line.startsWith('#EXT-X-STREAM-INF:')) {
      const audioAttr = /AUDIO="([^"]+)"/.exec(line)?.[1];
      if (audioAttr && !audioGroups.has(audioAttr)) {
        throw new Error(`Variant references undefined audio group ${audioAttr}`);
      }
      expectingVariant = true;
      continue;
    }
    if (line.startsWith('#')) continue;
    if (!expectingVariant) continue;
    await validateReference(baseDir, line, 'video');
    variantPlaylists.push(line);
    expectingVariant = false;
  }
  if (expectingVariant) throw new Error('Master playlist ends with EXT-X-STREAM-INF without a URI');
  if (variantPlaylists.length === 0) throw new Error('Master playlist has no playable variants');
  if (new Set(variantPlaylists).size !== variantPlaylists.length) {
    throw new Error('Master playlist contains duplicate variant URIs');
  }
  return { variantPlaylists, audioPlaylists };
}

async function validateReference(baseDir: string, uri: string, kind: 'audio' | 'video'): Promise<void> {
  if (/^[a-z][a-z0-9+.-]*:/i.test(uri) || uri.startsWith('//') || uri.startsWith('/') || uri.includes('..') || uri.includes('\\')) {
    throw new Error(`Master playlist ${kind} reference must be relative and safe: ${uri}`);
  }
  const relCheck = validateRelativeOutputKey(uri);
  if (!relCheck.ok) throw new Error(`Master playlist has invalid ${kind} reference ${uri}: ${relCheck.reason}`);
  const playlistPath = safeJoin(baseDir, uri);
  await validateMediaPlaylistFile(playlistPath);
}

export async function validateWebVtt(filePath: string, allowStoryboardPayload = false): Promise<void> {
  const content = await fs.readFile(filePath, 'utf8');
  if (!/^WEBVTT(?:[ \t].*)?(?:\r?\n|$)/.test(content)) {
    throw new Error(`WebVTT file ${filePath} is missing the WEBVTT header`);
  }
  if (!content.includes('-->')) throw new Error(`WebVTT file ${filePath} has no cues`);
  if (!allowStoryboardPayload) return;
  const dir = path.dirname(filePath);
  const lines = content.split(/\r?\n/).map((line) => line.trim());
  for (const line of lines) {
    if (!line || line.startsWith('WEBVTT') || line.startsWith('NOTE') || line.includes('-->')) continue;
    const match = /^([A-Za-z0-9._/-]+)#xywh=(\d+),(\d+),(\d+),(\d+)$/.exec(line);
    if (!match) throw new Error(`Invalid storyboard reference in ${filePath}: ${line}`);
    const ref = match[1] ?? '';
    const relCheck = validateRelativeOutputKey(ref);
    if (!relCheck.ok) throw new Error(`Unsafe storyboard image reference: ${ref}`);
    const stat = await fs.stat(safeJoin(dir, ref));
    if (!stat.isFile() || stat.size <= 0) throw new Error(`Missing storyboard image ${ref}`);
  }
}

export function estimateBandwidthBps(totalBytes: number, durationSeconds: number): number {
  if (totalBytes <= 0 || durationSeconds <= 0) return 0;
  return Math.round((totalBytes * 8) / durationSeconds);
}

export function parseBitrateToBps(value: string): number {
  const match = /^(\d+(?:\.\d+)?)\s*([kmg]?)$/i.exec(value.trim());
  if (!match) return 128_000;
  const amount = Number(match[1]);
  const unit = (match[2] ?? '').toLowerCase();
  const multiplier = unit === 'g' ? 1_000_000_000 : unit === 'm' ? 1_000_000 : unit === 'k' ? 1000 : 1;
  return Math.round(amount * multiplier);
}
