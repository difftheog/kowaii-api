import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Episode, ProcessingStatus } from '../src/domain/types';
import { animeIdFor, episodeIdFor, seasonIdFor } from '../src/utils/ids';
import { createTestContext, type TestContext, TEST_API_SECRET } from './helpers';

describe('playback API errors and validation', () => {
  let ctx: TestContext;
  let animeId = '';
  const episodes: Record<string, Episode> = {};

  async function inject(pathname: string, init?: RequestInit) {
    return ctx.app.inject({
      method: (init?.method as 'GET' | 'POST' | undefined) ?? 'GET',
      url: pathname,
      headers: init?.headers as Record<string, string> | undefined,
    });
  }

  beforeAll(async () => {
    ctx = await createTestContext({ listen: false });
    const anime = await ctx.repository.createAnimeIfAbsent({
      id: animeIdFor('error-show'),
      title: 'Error Show',
      slug: 'error-show',
    });
    animeId = anime.id;
    const season = await ctx.repository.createSeasonIfAbsent({
      id: seasonIdFor(anime.id, 1),
      animeId: anime.id,
      number: 1,
    });
    const statuses: Array<[number, ProcessingStatus]> = [
      [1, 'transcoding'],
      [2, 'failed'],
      [3, 'needs_review'],
      [4, 'completed'],
      [5, 'completed'],
    ];
    for (const [number, status] of statuses) {
      const id = episodeIdFor(anime.id, 1, number);
      const created = await ctx.repository.createEpisodeIfAbsent({
        id,
        animeId: anime.id,
        seasonId: season.id,
        episodeNumber: number,
        title: `Episode ${number}`,
        sourceAssetId: `src_${number.toString(16).padStart(16, '0')}`,
        status,
      });
      let episode = created.episode;
      if (number === 2) {
        episode = await ctx.repository.updateEpisode(id, { processingError: 'FFmpeg failed' });
      }
      if (number === 3) {
        episode = await ctx.repository.updateEpisode(id, { reviewReason: 'Ambiguous filename' });
      }
      if (number === 4) {
        // Corrupt/incomplete completed row: no master key -> must not be advertised.
        episode = await ctx.repository.updateEpisode(id, { hlsMasterKey: null });
      }
      if (number === 5) {
        episode = await ctx.repository.updateEpisode(id, {
          hlsMasterKey: 'processed/anime/missing/master.m3u8',
          hlsPrefix: 'processed/anime/missing',
          qualities: [],
          audioTracks: [],
          subtitleTracks: [],
          unsupportedSubtitles: [],
          completedAt: new Date(),
        });
      }
      episodes[String(number)] = episode;
    }
  });

  afterAll(async () => {
    if (ctx) await ctx.close();
  });

  it('returns 404 for unknown anime and episodes', async () => {
    const anime = await inject(`/api/v1/anime/${animeIdFor('does-not-exist')}`);
    expect(anime.statusCode).toBe(404);
    expect(anime.json().error.code).toBe('ANIME_NOT_FOUND');

    const episode = await inject(`/api/v1/episodes/${episodeIdFor(animeId, 9, 9)}/stream`);
    expect(episode.statusCode).toBe(404);
    expect(episode.json().error.code).toBe('EPISODE_NOT_FOUND');

    const reprocess = await inject(`/api/v1/admin/episodes/${episodeIdFor(animeId, 9, 9)}/reprocess`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TEST_API_SECRET}` },
    });
    expect(reprocess.statusCode).toBe(404);
  });

  it('returns 409 EPISODE_PROCESSING for in-flight episodes', async () => {
    for (const path of ['stream', 'servers', 'subtitles', '']) {
      const suffix = path ? `/${path}` : '';
      const response = await inject(`/api/v1/episodes/${episodes['1']!.id}${suffix}`);
      expect(response.statusCode).toBe(409);
      expect(response.json().error.code).toBe('EPISODE_PROCESSING');
      expect(response.json().error.details.status).toBe('transcoding');
    }
  });

  it('returns 409 EPISODE_UNAVAILABLE for failed and needs_review episodes', async () => {
    for (const key of ['2', '3']) {
      const response = await inject(`/api/v1/episodes/${episodes[key]!.id}/stream`);
      expect(response.statusCode).toBe(409);
      expect(response.json().error.code).toBe('EPISODE_UNAVAILABLE');
    }
  });

  it('never advertises a completed row without a master playlist key', async () => {
    const detail = await inject(`/api/v1/episodes/${episodes['4']!.id}/stream`);
    expect(detail.statusCode).toBe(409);
    expect(detail.json().error.code).toBe('STREAM_UNAVAILABLE');

    const episodesResponse = await inject(`/api/v1/anime/${animeId}/episodes`);
    expect(episodesResponse.statusCode).toBe(200);
    const ids = episodesResponse.json().episodes.map((episode: { id: string }) => episode.id);
    expect(ids).not.toContain(episodes['4']!.id);
    expect(ids).toContain(episodes['5']!.id);

    const animeResponse = await inject(`/api/v1/anime/${animeId}`);
    expect(animeResponse.statusCode).toBe(200);
    const listedIds = animeResponse.json().anime.seasons.flatMap((season: any) =>
      season.episodes.map((episode: any) => episode.id),
    );
    expect(listedIds).toEqual([episodes['5']!.id]);
  });

  it('validates ids, query parameters and pagination', async () => {
    expect((await inject('/api/v1/episodes/not-an-id/stream')).statusCode).toBe(400);
    expect((await inject('/api/v1/anime/123')).statusCode).toBe(400);
    expect((await inject('/api/v1/search?limit=0')).statusCode).toBe(400);
    expect((await inject('/api/v1/search?limit=51')).statusCode).toBe(400);
    expect((await inject('/api/v1/search?offset=-1')).statusCode).toBe(400);
    expect((await inject(`/api/v1/search?q=${'x'.repeat(101)}`)).statusCode).toBe(400);
    expect((await inject(`/api/v1/anime/${animeId}/episodes?season=0`)).statusCode).toBe(400);
    expect((await inject('/api/v1/search?limit=abc')).statusCode).toBe(400);
    expect((await inject('/api/v1/not-a-route')).statusCode).toBe(404);
  });

  it('never exposes admin routes without the correct secret', async () => {
    for (const [method, path] of [
      ['POST', '/api/v1/admin/scan'],
      ['POST', `/api/v1/admin/episodes/${episodes['1']!.id}/reprocess`],
      ['GET', '/api/v1/admin/jobs'],
      ['GET', '/api/v1/admin/health'],
    ] as const) {
      const missing = await ctx.app.inject({ method, url: path });
      expect(missing.statusCode).toBe(401);
      const wrong = await ctx.app.inject({ method, url: path, headers: { 'x-api-key': 'wrong-secret' } });
      expect(wrong.statusCode).toBe(401);
    }
    const badFilter = await inject('/api/v1/admin/jobs?status=unknown', {
      headers: { Authorization: `Bearer ${TEST_API_SECRET}` },
    });
    expect(badFilter.statusCode).toBe(400);
  });

  it('applies rate limiting to public endpoints and returns a clean 429', async () => {
    const limited = await createTestContext({
      listen: false,
      envOverrides: { PUBLIC_RATE_LIMIT_MAX: '3', PUBLIC_RATE_LIMIT_WINDOW: '1 minute' },
    });
    try {
      // /healthz is an infrastructure liveness probe and is exempt from the public API limiter.
      for (let index = 0; index < 5; index += 1) {
        const health = await limited.app.inject({ method: 'GET', url: '/healthz' });
        expect(health.statusCode).toBe(200);
      }
      const statuses: number[] = [];
      for (let index = 0; index < 4; index += 1) {
        const response = await limited.app.inject({ method: 'GET', url: '/api/v1/search?q=test' });
        statuses.push(response.statusCode);
        if (response.statusCode === 429) {
          expect(response.json().error.code).toBe('RATE_LIMITED');
        }
      }
      expect(statuses).toEqual([200, 200, 200, 429]);
    } finally {
      await limited.close();
    }
  });
});