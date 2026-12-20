import { describe, expect, it } from 'vitest';
import { parseOriginalObjectKey } from '../src/modules/discovery/filename-parser';

const PREFIXES = ['anime/', 'uploads/'];

function parse(key: string) {
  return parseOriginalObjectKey(key, PREFIXES);
}

describe('filename parser: valid layouts and markers', () => {
  it('parses the primary anime/Season folder layout', () => {
    const result = parse('anime/Attack-on-Titan/Season-01/Attack-on-Titan-S01E01.mkv');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      animeTitle: 'Attack on Titan',
      animeSlug: 'attack-on-titan',
      seasonNumber: 1,
      episodeNumber: 1,
      episodeTitle: null,
      extension: 'mkv',
      marker: 'SxxExx',
    });
  });

  it('parses S1E1 without zero padding', () => {
    const result = parse('anime/Solo-Leveling/Season-01/Solo-Leveling-S1E2.mp4');
    expect(result.ok && result.value).toMatchObject({
      animeTitle: 'Solo Leveling',
      seasonNumber: 1,
      episodeNumber: 2,
      extension: 'mp4',
    });
  });

  it('parses uploads/Naruto/Naruto-Episode-001.mkv and defaults season to 1', () => {
    const result = parse('uploads/Naruto/Naruto-Episode-001.mkv');
    expect(result.ok && result.value).toMatchObject({
      animeTitle: 'Naruto',
      animeSlug: 'naruto',
      seasonNumber: 1,
      episodeNumber: 1,
      marker: 'Episode',
    });
  });

  it.each([
    ['uploads/Naruto/Naruto-EP02.mkv', 1, 2, 'Episode'],
    ['uploads/Naruto/Naruto_E03.mkv', 1, 3, 'E'],
    ['uploads/Naruto/Naruto 01x04.mkv', 1, 4, 'NxN'],
    ['uploads/Naruto/Naruto-01x05.mov', 1, 5, 'NxN'],
    ['uploads/Naruto/Naruto-Ep06.avi', 1, 6, 'Episode'],
    ['uploads/Naruto/Naruto-E07.webm', 1, 7, 'E'],
  ])('parses %s', (key, season, episode, marker) => {
    const result = parse(key);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.seasonNumber).toBe(season);
    expect(result.value.episodeNumber).toBe(episode);
    expect(result.value.marker).toBe(marker);
  });

  it('parses NxN with a matching season folder', () => {
    const result = parse('anime/One-Piece/Season-02/One-Piece-02x05.webm');
    expect(result.ok && result.value).toMatchObject({ seasonNumber: 2, episodeNumber: 5 });
  });

  it('accepts "Season 01" and extracts a clean episode title', () => {
    const result = parse('anime/Overgeared/Season 01/Overgeared - S01E12 - Leveling Up [1080p].mkv');
    expect(result.ok && result.value).toMatchObject({
      animeTitle: 'Overgeared',
      seasonNumber: 1,
      episodeNumber: 12,
      episodeTitle: 'Leveling Up',
    });
  });

  it('treats release tags as no episode title', () => {
    const result = parse('uploads/Naruto/Naruto-Episode-001-1080p-x264.mkv');
    expect(result.ok && result.value.episodeTitle).toBeNull();
  });

  it('supports Sxx season folders and filenames without a title prefix', () => {
    const result = parse('anime/Show/S01/S01E01.mkv');
    expect(result.ok && result.value).toMatchObject({
      animeTitle: 'Show',
      seasonNumber: 1,
      episodeNumber: 1,
    });
  });

  it('uses the season folder when the marker has no season', () => {
    const result = parse('anime/Show/Season-03/Show-E05.mkv');
    expect(result.ok && result.value).toMatchObject({ seasonNumber: 3, episodeNumber: 5 });
  });

  it('uses the marker season when there is no season folder', () => {
    const result = parse('uploads/Show/Show-S02E04.mkv');
    expect(result.ok && result.value).toMatchObject({ seasonNumber: 2, episodeNumber: 4 });
  });

  it('handles underscores in folder names', () => {
    const result = parse('uploads/Re_Zero/Re_Zero-Episode-01.mkv');
    expect(result.ok && result.value).toMatchObject({ animeTitle: 'Re Zero', animeSlug: 're-zero' });
  });

  it('handles episode titles after Episode markers', () => {
    const result = parse('uploads/Naruto/Naruto - Episode 01 - The Beginning.mkv');
    expect(result.ok && result.value).toMatchObject({ episodeNumber: 1, episodeTitle: 'The Beginning' });
  });

  it('is case-insensitive for markers and extensions', () => {
    const result = parse('uploads/Naruto/Naruto-s01e01.MKV');
    expect(result.ok && result.value).toMatchObject({ seasonNumber: 1, episodeNumber: 1, extension: 'mkv' });
  });
});

describe('filename parser: ambiguity is marked for review, never guessed', () => {
  it.each([
    ['anime/Show/Season-01/Show-S01E01-E02.mkv', 'MULTIPLE_EPISODE_MARKERS'],
    ['anime/Show/Season-01/Show-S01E01-02x02.mkv', 'MULTIPLE_EPISODE_MARKERS'],
    ['anime/Show/Season-01/Show.mkv', 'NO_EPISODE_MARKER'],
    ['uploads/Show/Show-01.mkv', 'NO_EPISODE_MARKER'],
    ['anime/Show/Season-01/Show-S02E01.mkv', 'SEASON_MISMATCH'],
    ['anime/Show/Season-01/Other-Show-S01E01.mkv', 'TITLE_MISMATCH'],
    ['uploads/Naruto/Naruto Shippuden - S01E01.mkv', 'TITLE_MISMATCH'],
    ['anime/Show/Extras/Show-S01E01.mkv', 'UNRECOGNIZED_SEASON_DIRECTORY'],
    ['anime/Show/Season-01/Extra/Show-S01E01.mkv', 'INVALID_LAYOUT'],
    ['anime/Show.mkv', 'INVALID_LAYOUT'],
    ['uploads/Show-S01E01.mkv', 'INVALID_LAYOUT'],
    ['anime/Show/Season-01/Show-S00E01.mkv', 'INVALID_SEASON'],
    ['anime/Show/Season-01/Show-S01E00.mkv', 'INVALID_EPISODE'],
    ['anime/Show/Season-01/Show-S01E01.txt', 'UNSUPPORTED_EXTENSION'],
    ['processed/anime/Show/Season-01/Show-S01E01.mkv', 'INVALID_KEY'],
    ['other/Show/Season-01/Show-S01E01.mkv', 'INVALID_KEY'],
    ['anime/Show/../Show-S01E01.mkv', 'INVALID_KEY'],
    ['anime/Show\\Season-01\\Show-S01E01.mkv', 'INVALID_KEY'],
    ['/anime/Show/Season-01/Show-S01E01.mkv', 'INVALID_KEY'],
    ['anime//Show-S01E01.mkv', 'INVALID_KEY'],
    ['anime/.hidden/Show-S01E01.mkv', 'INVALID_KEY'],
    ['anime/Show/Season-01/Show-S01E01.mp3', 'UNSUPPORTED_EXTENSION'],
  ])('marks %s as %s', (key, code) => {
    const result = parse(key);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe(code);
    expect(result.reason.length).toBeGreaterThan(5);
  });

  it('does not treat a resolution like 1920x1080 as an episode marker', () => {
    const result = parse('uploads/Show/Show 1920x1080.mkv');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('NO_EPISODE_MARKER');
  });

  it('rejects folder titles without any usable characters', () => {
    const result = parse('uploads/---/---.mkv');
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe('MISSING_TITLE');
  });
});