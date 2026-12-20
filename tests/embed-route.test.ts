import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { decodeRouteKey, encodeRouteKey, routeString } from '../src/modules/embed/player-page';
import { animeIdFor, episodeIdFor, seasonIdFor } from '../src/utils/ids';
import { createTestContext, type TestContext } from './helpers';

function payloadOf(html: string): any {
  const match = /window\.__vct_e__=(\{.*?\})<\/script>/s.exec(html);
  if (!match?.[1]) throw new Error('window.__vct_e__ missing');
  return JSON.parse(match[1]);
}

describe('embed player routes', () => {
  let ctx: TestContext;
  const ids: string[] = [];

  beforeAll(async () => {
    ctx = await createTestContext({ listen: false });
    const anime = await ctx.repository.createAnimeIfAbsent({
      id: animeIdFor('compat-show'),
      title: 'Compat <Show>',
      slug: 'compat-show',
    });
    const season = await ctx.repository.createSeasonIfAbsent({
      id: seasonIdFor(anime.id, 1),
      animeId: anime.id,
      number: 1,
    });
    await ctx.repository.setSeasonExternalIds(season.id, { anilistId: 101921, malId: 37999 });
    for (const [number, status] of [
      [1, 'completed'],
      [2, 'completed'],
      [3, 'transcoding'],
      [4, 'completed'],
    ] as const) {
      const created = await ctx.repository.createEpisodeIfAbsent({
        id: episodeIdFor(anime.id, 1, number),
        animeId: anime.id,
        seasonId: season.id,
        episodeNumber: number,
        title: number === 2 ? null : `Title ${number}`,
        sourceAssetId: `src_${number.toString(16).padStart(16, '0')}`,
        status,
      });
      ids.push(created.episode.id);
      if (status === 'completed') {
        await ctx.repository.updateEpisode(created.episode.id, {
          hlsMasterKey: `processed/anime/test/${number}/master.m3u8`,
          hlsPrefix: `processed/anime/test/${number}`,
          posterKey: `processed/anime/test/${number}/poster.jpg`,
          completedAt: new Date(),
        });
      }
    }
  });

  afterAll(async () => {
    if (ctx) await ctx.close();
  });

  it('renders the player page with server-side episode data for /s-1', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/s-1/101921/1/sub' });
    expect(response.statusCode).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.headers['content-security-policy']).toBe('frame-ancestors *');
    expect(response.body).toContain('/assets/kowaii-player-entry.js');
    expect(response.body).not.toContain('Compat <Show>');
    const payload = payloadOf(response.body);
    expect(payload.route).toBe(routeString({ server: '1', id: '101921', episode: 1, language: 'sub' }));
    expect(payload.route).toBe('/s?k=MSwxMDE5MjEsMSxzdWI');
    expect(payload.episode.episodeId).toBe(ids[0]);
    expect(payload.episode.title).toBe('Title 1');
    expect(payload.episode.previous).toBeNull();
    // Episode 3 is still transcoding, so "next" skips it.
    expect(payload.episode.next.episodeNumber).toBe(2);
    expect(payload.episode.next.title).toBe('Compat <Show>');
    expect(payload.episode.image).toContain('poster.jpg');
  });

  it('skips unplayable episodes for prev/next and supports /s-2 and /s?k=', async () => {
    const viaMal = await ctx.app.inject({ method: 'GET', url: '/s-2/37999/4/dub' });
    expect(viaMal.statusCode).toBe(200);
    expect(payloadOf(viaMal.body).episode.previous.episodeNumber).toBe(2);

    const key = encodeRouteKey({ server: '1', id: '101921', episode: 2, language: 'dub' });
    const viaKey = await ctx.app.inject({ method: 'GET', url: `/s?k=${key}` });
    expect(viaKey.statusCode).toBe(200);
    expect(payloadOf(viaKey.body).route).toBe(`/s?k=${key}`);
  });

  it('returns player error codes with matching HTTP status', async () => {
    const cases: Array<[string, number, string]> = [
      ['/s-1/101921/3/sub', 503, 'STREAM_UNAVAILABLE'],
      ['/s-1/101921/9/sub', 404, 'EPISODE_NOT_FOUND'],
      ['/s-1/555/1/sub', 404, 'ANIME_NOT_FOUND'],
      ['/s-1/101921/1/english', 404, 'INVALID_EMBED'],
      ['/s-1/abc/1/sub', 404, 'INVALID_EMBED'],
      ['/s?k=bm9wZQ', 404, 'INVALID_EMBED'],
    ];
    for (const [url, status, code] of cases) {
      const response = await ctx.app.inject({ method: 'GET', url });
      expect(response.statusCode, url).toBe(status);
      expect(payloadOf(response.body).errorCode, url).toBe(code);
    }
  });

  it('round-trips route keys and rejects non-canonical ones', () => {
    const route = { server: '2', id: '37999', episode: 12, language: 'dub' } as const;
    expect(decodeRouteKey(encodeRouteKey(route))).toEqual(route);
    expect(decodeRouteKey('MSwwLDEsc3Vi')).toBeNull(); // id 0
    expect(decodeRouteKey('!!!')).toBeNull();
  });

  it('redirects /embed/:episodeId to the AniList route', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: `/embed/${ids[0]}?autostart=1&ts=12.5&language=dub` });
    expect(response.statusCode).toBe(302);
    expect(String(response.headers.location)).toBe('/s-1/101921/1/dub?autostart=1&ts=12.5');
  });

  it('serves the static site locally and keeps JSON 404s for the API', async () => {
    const index = await ctx.app.inject({ method: 'GET', url: '/' });
    expect(index.statusCode).toBe(200);
    expect(index.headers['content-type']).toContain('text/html');
    const sdk = await ctx.app.inject({ method: 'GET', url: '/embed-api.js' });
    expect(sdk.statusCode).toBe(200);
    expect(sdk.body).toContain('createPlayerClient');
    const runtime = await ctx.app.inject({ method: 'GET', url: '/runtime.js' });
    expect(runtime.body).toContain('__oct');
    const traversal = await ctx.app.inject({ method: 'GET', url: '/assets/..%2F..%2Fsrc%2Fapp.ts' });
    expect(traversal.statusCode).toBe(404);
    const api = await ctx.app.inject({ method: 'GET', url: '/api/v1/nope' });
    expect(api.statusCode).toBe(404);
    expect(api.headers['content-type']).toContain('application/json');
  });
});
