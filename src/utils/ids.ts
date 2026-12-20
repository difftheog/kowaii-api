import { createHash, randomUUID } from 'node:crypto';

export function stableId(prefix: string, seed: string, hexLength = 16): string {
  const digest = createHash('sha256').update(seed).digest('hex').slice(0, hexLength);
  return `${prefix}_${digest}`;
}

export function animeIdFor(slug: string): string {
  return stableId('an', `anime:${slug}`);
}

export function seasonIdFor(animeId: string, seasonNumber: number): string {
  return stableId('se', `season:${animeId}:${seasonNumber}`);
}

export function episodeIdFor(animeId: string, seasonNumber: number, episodeNumber: number): string {
  return stableId('ep', `episode:${animeId}:${seasonNumber}:${episodeNumber}`);
}

export function sourceAssetIdFor(objectKey: string): string {
  return stableId('src', `source:${objectKey}`);
}

export function newJobId(): string {
  return randomUUID();
}

const SAFE_INTERNAL_ID = /^[a-z]{2,4}_[a-f0-9]{8,32}$/;
const SAFE_JOB_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertSafeInternalId(id: string, label = 'id'): string {
  if (!SAFE_INTERNAL_ID.test(id)) {
    throw new Error(`Unsafe ${label}: ${id}`);
  }
  return id;
}

export function assertSafeJobId(id: string): string {
  if (!SAFE_JOB_ID.test(id)) {
    throw new Error(`Unsafe job id: ${id}`);
  }
  return id;
}

export function isUuid(value: string): boolean {
  return SAFE_JOB_ID.test(value);
}
