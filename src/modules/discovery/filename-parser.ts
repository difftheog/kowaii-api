import type { ParsedEpisodeMetadata } from '../../domain/types';
import { getExtension, isSupportedVideoExtension, validateDiscoveryKey } from '../storage/keys';

const SEASON_DIR_RE = /^(?:season|series|s)[ ._-]*(\d{1,3})$/i;

interface MarkerMatch {
  type: 'SxxExx' | 'NxN' | 'Episode' | 'E';
  raw: string;
  start: number;
  end: number;
  season: number | null;
  episode: number;
}

const MARKER_PATTERNS: Array<{
  type: MarkerMatch['type'];
  regex: RegExp;
  seasonGroup: number | null;
  episodeGroup: number;
}> = [
  {
    type: 'SxxExx',
    regex: /(?<![A-Za-z0-9])S(\d{1,2})[ ._-]*E(\d{1,4})(?![0-9])/gi,
    seasonGroup: 1,
    episodeGroup: 2,
  },
  {
    type: 'NxN',
    regex: /(?<![A-Za-z0-9])(\d{1,2})x(\d{1,4})(?![0-9])/gi,
    seasonGroup: 1,
    episodeGroup: 2,
  },
  {
    type: 'Episode',
    regex: /(?<![A-Za-z0-9])(?:Episode|Ep)[ ._-]*(\d{1,4})(?![0-9])/gi,
    seasonGroup: null,
    episodeGroup: 1,
  },
  {
    type: 'E',
    regex: /(?<![A-Za-z0-9])E(\d{1,4})(?![0-9])/gi,
    seasonGroup: null,
    episodeGroup: 1,
  },
];

export type ParseFailureCode =
  | 'INVALID_KEY'
  | 'UNSUPPORTED_EXTENSION'
  | 'INVALID_LAYOUT'
  | 'MISSING_TITLE'
  | 'UNRECOGNIZED_SEASON_DIRECTORY'
  | 'NO_EPISODE_MARKER'
  | 'MULTIPLE_EPISODE_MARKERS'
  | 'INVALID_SEASON'
  | 'INVALID_EPISODE'
  | 'SEASON_MISMATCH'
  | 'TITLE_MISMATCH';

export type ParseResult =
  | { ok: true; value: ParsedEpisodeMetadata }
  | { ok: false; code: ParseFailureCode; reason: string };

export function slugifyTitle(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeTitleKey(title: string): string {
  return slugifyTitle(title).replace(/-/g, '');
}

export function displayTitleFromFolder(segment: string): string {
  return segment
    .replace(/_+/g, ' ')
    .replace(/-+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function maskRange(text: string, start: number, end: number): string {
  return text.slice(0, start) + ' '.repeat(end - start) + text.slice(end);
}

function findEpisodeMarkers(baseName: string): MarkerMatch[] {
  let remaining = baseName;
  const found: MarkerMatch[] = [];

  for (const pattern of MARKER_PATTERNS) {
    pattern.regex.lastIndex = 0;
    const matches = [...remaining.matchAll(pattern.regex)];
    for (const match of matches) {
      const raw = match[0];
      const start = match.index ?? 0;
      const end = start + raw.length;
      const seasonText = pattern.seasonGroup === null ? null : match[pattern.seasonGroup];
      const episodeText = match[pattern.episodeGroup];
      if (episodeText === undefined) continue;
      const season = seasonText === null || seasonText === undefined ? null : Number(seasonText);
      const episode = Number(episodeText);
      found.push({ type: pattern.type, raw, start, end, season, episode });
    }
    // Mask matches so an E01 inside S01E01 is not counted as a second marker.
    for (const match of matches.sort((a, b) => (b.index ?? 0) - (a.index ?? 0))) {
      const start = match.index ?? 0;
      remaining = maskRange(remaining, start, start + match[0].length);
    }
  }

  return found.sort((a, b) => a.start - b.start);
}

function cleanEpisodeTitle(tail: string): string | null {
  let text = tail.replace(/^[\s._-]+/, '');
  text = text.replace(/[[(][^\])]*[\])]/g, ' ');
  const releaseTagRe =
    /(?:^|[\s._-])(?:2160p|1440p|1080p|720p|480p|360p|4k|uhd|web[-._ ]?dl|webrip|web|bluray|blu[-._ ]?ray|bdrip|brrip|hdtv|x264|x265|h\.?264|h\.?265|hevc|avc|aac\d*|ac3|eac3|dts|10bit|8bit|dual[-._ ]?audio|multi)(?=$|[\s._-])/i;
  const tag = releaseTagRe.exec(text);
  if (tag) text = text.slice(0, tag.index);
  text = text
    .replace(/^[\s._-]+|[\s._-]+$/g, '')
    .replace(/[\s._-]{2,}/g, ' ')
    .trim();
  if (!text) return null;
  return text.length > 120 ? text.slice(0, 120).trim() : text;
}

/**
 * Parse an original R2 object key into anime/season/episode metadata.
 *
 * Recognised layouts:
 *   <prefix><Anime>/Season-01/<Anime>-S01E01.mkv
 *   <prefix><Anime>/<Anime>-Episode-001.mkv
 *
 * Any ambiguity (missing marker, multiple markers, conflicting season folder,
 * filename title that disagrees with the folder) is returned as a review
 * failure instead of being guessed.
 */
export function parseOriginalObjectKey(key: string, prefixes: readonly string[]): ParseResult {
  const keyCheck = validateDiscoveryKey(key, prefixes);
  if (!keyCheck.ok) {
    return { ok: false, code: 'INVALID_KEY', reason: keyCheck.reason ?? 'Invalid object key' };
  }

  const extension = getExtension(key);
  if (!isSupportedVideoExtension(extension)) {
    return { ok: false, code: 'UNSUPPORTED_EXTENSION', reason: `Unsupported video extension .${extension}` };
  }

  const sortedPrefixes = [...prefixes].sort((a, b) => b.length - a.length);
  const prefix = sortedPrefixes.find((candidate) => key.startsWith(candidate));
  if (!prefix) {
    return { ok: false, code: 'INVALID_KEY', reason: 'Object is outside configured discovery prefixes' };
  }

  const relative = key.slice(prefix.length);
  const segments = relative.split('/');
  if (segments.length < 2) {
    return {
      ok: false,
      code: 'INVALID_LAYOUT',
      reason: `Expected ${prefix}<Anime>/[Season-NN/]<file>, got ${relative}`,
    };
  }
  if (segments.length > 3) {
    return {
      ok: false,
      code: 'INVALID_LAYOUT',
      reason: `Unexpected nested folders under ${prefix}: ${segments.slice(0, -1).join('/')}`,
    };
  }

  const animeFolder = segments[0] ?? '';
  const fileName = segments[segments.length - 1] ?? '';
  const animeTitle = displayTitleFromFolder(animeFolder);
  const animeSlug = slugifyTitle(animeTitle);
  const animeKey = normalizeTitleKey(animeTitle);
  if (!animeKey) {
    return { ok: false, code: 'MISSING_TITLE', reason: `Anime folder "${animeFolder}" has no usable title` };
  }

  let seasonFromFolder: number | null = null;
  if (segments.length === 3) {
    const seasonSegment = segments[1] ?? '';
    const seasonMatch = SEASON_DIR_RE.exec(seasonSegment);
    if (!seasonMatch) {
      return {
        ok: false,
        code: 'UNRECOGNIZED_SEASON_DIRECTORY',
        reason: `Unrecognized directory "${seasonSegment}" (expected Season-NN, Season NN or Sxx)`,
      };
    }
    seasonFromFolder = Number(seasonMatch[1]);
    if (!Number.isInteger(seasonFromFolder) || seasonFromFolder < 1 || seasonFromFolder > 100) {
      return { ok: false, code: 'INVALID_SEASON', reason: `Season folder number out of range: ${seasonSegment}` };
    }
  }

  const baseName = fileName.slice(0, fileName.length - extension.length - 1);
  const markers = findEpisodeMarkers(baseName);
  if (markers.length === 0) {
    return {
      ok: false,
      code: 'NO_EPISODE_MARKER',
      reason: `No episode marker found in "${fileName}" (expected S01E01, S1E1, 01x01, Episode 01, EP01 or E01)`,
    };
  }
  if (markers.length > 1) {
    return {
      ok: false,
      code: 'MULTIPLE_EPISODE_MARKERS',
      reason: `Multiple episode markers found in "${fileName}": ${markers.map((marker) => marker.raw.trim()).join(', ')}`,
    };
  }

  const marker = markers[0]!;
  if (!Number.isInteger(marker.episode) || marker.episode < 1 || marker.episode > 9999) {
    return { ok: false, code: 'INVALID_EPISODE', reason: `Episode number out of range in "${fileName}"` };
  }

  const seasonNumber = marker.season ?? seasonFromFolder ?? 1;
  if (!Number.isInteger(seasonNumber) || seasonNumber < 1 || seasonNumber > 100) {
    return { ok: false, code: 'INVALID_SEASON', reason: `Season number out of range in "${fileName}"` };
  }
  if (seasonFromFolder !== null && marker.season !== null && marker.season !== seasonFromFolder) {
    return {
      ok: false,
      code: 'SEASON_MISMATCH',
      reason: `Filename season S${String(marker.season).padStart(2, '0')} conflicts with folder season ${seasonFromFolder}`,
    };
  }

  const prefixText = baseName.slice(0, marker.start).replace(/^[\s._-]+|[\s._-]+$/g, '');
  const filenameTitleKey = normalizeTitleKey(prefixText);
  if (filenameTitleKey && filenameTitleKey !== animeKey) {
    return {
      ok: false,
      code: 'TITLE_MISMATCH',
      reason: `Filename title "${prefixText}" does not match anime folder "${animeTitle}"`,
    };
  }

  const episodeTitle = cleanEpisodeTitle(baseName.slice(marker.end));

  return {
    ok: true,
    value: {
      animeTitle,
      animeSlug,
      seasonNumber,
      episodeNumber: marker.episode,
      episodeTitle,
      extension,
      marker: marker.type,
    },
  };
}
