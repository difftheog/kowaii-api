import path from 'node:path';

export const SUPPORTED_VIDEO_EXTENSIONS = ['mkv', 'mp4', 'mov', 'avi', 'webm'] as const;
export type SupportedVideoExtension = (typeof SUPPORTED_VIDEO_EXTENSIONS)[number];

export const PROCESSED_PREFIX = 'processed/';
export const STAGING_PREFIX = 'processed/.staging/';

export const CONTENT_TYPES: Record<string, string> = {
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/mp2t',
  '.m4s': 'video/iso.segment',
  '.vtt': 'text/vtt',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.srt': 'application/x-subrip',
  '.ass': 'text/x-ssa',
  '.ssa': 'text/x-ssa',
  '.webp': 'image/webp',
};

export function contentTypeForPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return CONTENT_TYPES[ext] ?? 'application/octet-stream';
}

export function getExtension(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  return ext.startsWith('.') ? ext.slice(1) : ext;
}

export function isSupportedVideoExtension(ext: string): ext is SupportedVideoExtension {
  return (SUPPORTED_VIDEO_EXTENSIONS as readonly string[]).includes(ext.toLowerCase());
}

export interface KeyValidationResult {
  ok: boolean;
  reason?: string;
}

/**
 * Validate an R2 object key before it is stored or used in generated paths.
 * R2 keys are opaque strings, so this is deliberately strict: no traversal,
 * no backslashes, no control characters, no hidden segments and no empty
 * path components.
 */
export function validateObjectKey(key: string): KeyValidationResult {
  if (typeof key !== 'string' || key.length === 0) return { ok: false, reason: 'Empty object key' };
  if (key.length > 1024) return { ok: false, reason: 'Object key exceeds 1024 characters' };
  if (key.startsWith('/') || key.endsWith('/')) {
    return { ok: false, reason: 'Object key must not start or end with /' };
  }
  if (key.includes('\\')) return { ok: false, reason: 'Object key must not contain backslashes' };
  if (/[\u0000-\u001f\u007f]/.test(key)) {
    return { ok: false, reason: 'Object key must not contain control characters' };
  }
  const segments = key.split('/');
  for (const segment of segments) {
    if (!segment) return { ok: false, reason: 'Object key contains an empty path segment' };
    if (segment === '.' || segment === '..') {
      return { ok: false, reason: 'Object key contains a traversal segment' };
    }
    if (segment.startsWith('.')) return { ok: false, reason: 'Object key contains a hidden path segment' };
    if (segment.trim() !== segment) {
      return { ok: false, reason: 'Object key contains a path segment with surrounding whitespace' };
    }
  }
  return { ok: true };
}

/**
 * Safety-only validation for internal storage keys. Generated staging keys
 * intentionally contain a hidden `.staging` segment, so this differs from
 * validateObjectKey while still rejecting traversal and unsafe characters.
 */
export function validateStorageKey(key: string): KeyValidationResult {
  if (typeof key !== 'string' || key.length === 0) return { ok: false, reason: 'Empty object key' };
  if (key.length > 1024) return { ok: false, reason: 'Object key exceeds 1024 characters' };
  if (key.startsWith('/') || key.endsWith('/')) {
    return { ok: false, reason: 'Object key must not start or end with /' };
  }
  if (key.includes('\\')) return { ok: false, reason: 'Object key must not contain backslashes' };
  if (/[\u0000-\u001f\u007f]/.test(key)) {
    return { ok: false, reason: 'Object key must not contain control characters' };
  }
  const segments = key.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..')) {
    return { ok: false, reason: 'Object key contains an unsafe path segment' };
  }
  return { ok: true };
}

export function validateDiscoveryKey(key: string, prefixes: readonly string[]): KeyValidationResult {
  const base = validateObjectKey(key);
  if (!base.ok) return base;
  if (key.startsWith(PROCESSED_PREFIX)) {
    return { ok: false, reason: 'Generated processed/ objects are not originals' };
  }
  if (!prefixes.some((prefix) => key.startsWith(prefix))) {
    return { ok: false, reason: 'Object key is outside the configured discovery prefixes' };
  }
  return { ok: true };
}

/**
 * Generated output keys are relative paths inside an episode's HLS prefix.
 * They only contain conservative characters so they are safe in CDN URLs.
 */
export function validateRelativeOutputKey(relativeKey: string): KeyValidationResult {
  if (!relativeKey || relativeKey.length > 512) return { ok: false, reason: 'Invalid relative key length' };
  if (relativeKey.startsWith('/') || relativeKey.endsWith('/') || relativeKey.includes('\\')) {
    return { ok: false, reason: 'Relative output key must be a clean relative path' };
  }
  if (!/^[A-Za-z0-9._/-]+$/.test(relativeKey)) {
    return { ok: false, reason: 'Relative output key contains unsupported characters' };
  }
  const segments = relativeKey.split('/');
  if (segments.some((segment) => !segment || segment === '.' || segment === '..' || segment.startsWith('.'))) {
    return { ok: false, reason: 'Relative output key contains an unsafe path segment' };
  }
  return { ok: true };
}

export function buildProcessedPrefix(animeId: string, episodeId: string): string {
  if (!/^an_[a-f0-9]{16}$/.test(animeId)) throw new Error('Invalid anime id for processed prefix');
  if (!/^ep_[a-f0-9]{16}$/.test(episodeId)) throw new Error('Invalid episode id for processed prefix');
  return `processed/anime/${animeId}/${episodeId}`;
}

export function buildStagingPrefix(jobId: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jobId)) {
    throw new Error('Invalid job id for staging prefix');
  }
  return `${STAGING_PREFIX}${jobId}`;
}

export function safeJoin(root: string, relativeKey: string): string {
  const check = validateRelativeOutputKey(relativeKey);
  if (!check.ok) throw new Error(check.reason);
  const rootResolved = path.resolve(root);
  const target = path.resolve(rootResolved, ...relativeKey.split('/'));
  const relative = path.relative(rootResolved, target);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Path escapes its root directory');
  }
  return target;
}
