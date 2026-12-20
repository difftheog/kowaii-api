import { describe, expect, it } from 'vitest';
import { expectedOutputWidth, selectQualityProfiles } from '../src/modules/transcoding/profiles';

function names(width: number, height: number): string[] {
  return selectQualityProfiles(width, height).map((profile) => profile.name);
}

describe('quality profile selection', () => {
  it('generates 360p/480p/720p/1080p for a 1080p source', () => {
    expect(names(1920, 1080)).toEqual(['360p', '480p', '720p', '1080p']);
  });

  it('never upscales a 720p source to 1080p', () => {
    expect(names(1280, 720)).toEqual(['360p', '480p', '720p']);
  });

  it('never upscales a 480p source to 720p or 1080p', () => {
    expect(names(854, 480)).toEqual(['360p', '480p']);
  });

  it('generates only 360p for a 360p source', () => {
    expect(names(640, 360)).toEqual(['360p']);
  });

  it('keeps a native even-rounded rendition for sub-360p sources', () => {
    expect(names(320, 241)).toEqual(['240p']);
    expect(names(320, 240)).toEqual(['240p']);
  });

  it('caps 4K sources at 1080p', () => {
    expect(names(3840, 2160)).toEqual(['360p', '480p', '720p', '1080p']);
  });

  it('selects by height for wide cinematic sources', () => {
    expect(names(1920, 800)).toEqual(['360p', '480p', '720p']);
  });

  it('rejects invalid resolutions', () => {
    expect(() => selectQualityProfiles(0, 720)).toThrow(/Invalid source resolution/);
    expect(() => selectQualityProfiles(1280, Number.NaN)).toThrow(/Invalid source resolution/);
  });

  it('computes even output widths while preserving aspect ratio', () => {
    expect(expectedOutputWidth(1920, 1080, 720)).toBe(1280);
    expect(expectedOutputWidth(640, 480, 360)).toBe(480);
    expect(expectedOutputWidth(853, 480, 360)).toBe(640);
  });
});