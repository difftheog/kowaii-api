export interface QualityProfile {
  name: string;
  height: number;
}

export const STANDARD_QUALITY_HEIGHTS = [360, 480, 720, 1080] as const;

function evenFloor(value: number): number {
  return Math.max(2, Math.floor(value / 2) * 2);
}

/**
 * Choose quality profiles that never upscale the source. A 720p source gets
 * 360p/480p/720p, a 480p source gets 360p/480p, and sub-360p sources get a
 * single rendition at their native (even-rounded) height.
 */
export function selectQualityProfiles(sourceWidth: number, sourceHeight: number): QualityProfile[] {
  if (!Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) || sourceWidth < 2 || sourceHeight < 2) {
    throw new Error(`Invalid source resolution: ${sourceWidth}x${sourceHeight}`);
  }
  const profiles: QualityProfile[] = STANDARD_QUALITY_HEIGHTS.filter((height) => height <= sourceHeight).map(
    (height) => ({ name: `${height}p`, height }),
  );
  if (profiles.length === 0) {
    const height = evenFloor(sourceHeight);
    profiles.push({ name: `${height}p`, height });
  }
  return profiles;
}

export function expectedOutputWidth(sourceWidth: number, sourceHeight: number, targetHeight: number): number {
  const ratio = sourceWidth / sourceHeight;
  return Math.max(2, Math.round((targetHeight * ratio) / 2) * 2);
}
