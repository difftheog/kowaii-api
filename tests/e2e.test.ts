import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Episode } from '../src/domain/types';
import type { ScanSummary } from '../src/modules/discovery/scanner';
import { generateSampleMkv, type TestContext, createTestContext, TEST_API_SECRET } from './helpers';

const ORIGINAL_KEY = 'anime/Test-Anime/Season-01/Test-Anime-S01E01.mkv';
const DUPLICATE_KEY = 'anime/Test-Anime/Season-01/Test-Anime-S01E01-Alt.mkv';

describe('Kowaii end-to-end pipeline and playback API', () => {
  let ctx: TestContext;
  let animeId = '';
  let episodeId = '';
  let initialScan: ScanSummary;

  async function waitForCompletion(id: string): Promise<Episode> {
    await ctx.queue.waitForIdle();
    const episode = await ctx.repository.findEpisodeById(id);
    if (!episode) throw new Error(`Episode disappeared: ${id}`);
    if (episode.status !== 'completed') {
      const jobs = await ctx.repository.listJobs({ episodeId: id, limit: 10, offset: 0 });
      throw new Error(
        `Episode ${id} ended in ${episode.status}: ${episode.processingError ?? 'no error'}\n${JSON.stringify(jobs.items, null, 2)}`,
      );
    }
    return episode;
  }

  async function api(pathname: string, init?: RequestInit): Promise<Response> {
    return fetch(`${ctx.apiBase}${pathname}`, init);
  }

  async function adminPost(pathname: string): Promise<Response> {
    return api(pathname, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TEST_API_SECRET}` },
    });
  }

  beforeAll(async () => {
    ctx = await createTestContext({ listen: true });
    const fixture = path.join(ctx.root, 'fixture-720p.mkv');
    await generateSampleMkv(fixture, { width: 1280, height: 720, durationSeconds: 4 });
    await ctx.storage.uploadFile(ORIGINAL_KEY, fixture, { contentType: 'video/x-matroska' });
    initialScan = await ctx.scanner.scan('manual');
    expect(initialScan.discovered).toBe(1);
    expect(initialScan.queued).toBe(1);
    const search = await ctx.repository.searchAnime('Test-Anime', 10, 0);
    expect(search.items).toHaveLength(1);
    animeId = search.items[0]!.anime.id;
    const source = await ctx.repository.findSourceByKey(ORIGINAL_KEY);
    expect(source).not.toBeNull();
    const episode = source ? await ctx.repository.findEpisodeBySourceAssetId(source.id) : null;
    expect(episode).not.toBeNull();
    episodeId = episode!.id;
    await waitForCompletion(episodeId);
  });

  afterAll(async () => {
    if (ctx) await ctx.close();
  });

  it('transcodes all supported qualities, two audio tracks and two WebVTT subtitles', async () => {
    const episode = await ctx.repository.findEpisodeById(episodeId);
    expect(episode?.status).toBe('completed');
    expect(episode?.qualities.map((item) => item.quality)).toEqual(['360p', '480p', '720p']);
    expect(episode?.audioTracks).toHaveLength(2);
    expect(episode?.audioTracks.map((item) => item.language).sort()).toEqual(['en', 'ja']);
    expect(episode?.audioTracks.find((item) => item.default)?.language).toBe('ja');
    expect(episode?.subtitleTracks).toHaveLength(2);
    expect(episode?.subtitleTracks.map((item) => item.language).sort()).toEqual(['en', 'ja']);
    expect(episode?.subtitleTracks.find((item) => item.default)?.language).toBe('en');
    expect(episode?.unsupportedSubtitles).toHaveLength(0);
    expect(episode?.width).toBe(1280);
    expect(episode?.height).toBe(720);
    expect(episode?.durationSeconds).toBeGreaterThan(3);

    const prefix = `processed/anime/${animeId}/${episodeId}`;
    const keys = (await ctx.storage.listObjects(`${prefix}/`)).map((item) => item.key);
    expect(keys).toContain(`${prefix}/master.m3u8`);
    expect(keys.some((key) => key.startsWith(`${prefix}/360p/segment_`))).toBe(true);
    expect(keys.some((key) => key.startsWith(`${prefix}/480p/segment_`))).toBe(true);
    expect(keys.some((key) => key.startsWith(`${prefix}/720p/segment_`))).toBe(true);
    expect(keys.some((key) => key.startsWith(`${prefix}/audio/ja-1/segment_`))).toBe(true);
    expect(keys.some((key) => key.startsWith(`${prefix}/audio/en-2/segment_`))).toBe(true);
    expect(keys).toContain(`${prefix}/subtitles/en-1.vtt`);
    expect(keys).toContain(`${prefix}/subtitles/ja-2.vtt`);
    expect(keys.some((key) => key.startsWith(`${prefix}/subtitles/original/`))).toBe(true);
    expect(keys).toContain(`${prefix}/thumbnails/poster.jpg`);
    expect(keys).toContain(`${prefix}/thumbnails/storyboard.vtt`);
    expect(keys.some((key) => /sprite_\d{3}\.jpg$/.test(key))).toBe(true);

    const master = await fs.readFile(path.join(ctx.storage.getRootDir(), 'objects', ...prefix.split('/'), 'master.m3u8'), 'utf8');
    expect(master).toContain('#EXT-X-STREAM-INF');
    expect(master).toContain('360p/index.m3u8');
    expect(master).toContain('480p/index.m3u8');
    expect(master).toContain('720p/index.m3u8');
    expect(master).not.toContain('1080p/index.m3u8');
    expect(master.match(/#EXT-X-MEDIA:TYPE=AUDIO/g)).toHaveLength(2);
    expect(master).toContain('NAME="Japanese"');
    expect(master).toContain('NAME="English"');
  });

  it('serves playback metadata, servers, episode detail and subtitles', async () => {
    const streamResponse = await api(`/api/v1/episodes/${episodeId}/stream`);
    expect(streamResponse.status).toBe(200);
    const stream = (await streamResponse.json()) as any;
    expect(stream).toMatchObject({
      success: true,
      server: 'Kowaii',
      type: 'hls',
      episodeId,
    });
    expect(stream.sources).toHaveLength(1);
    expect(stream.sources[0].quality).toBe('auto');
    expect(stream.sources[0].url.startsWith(`${ctx.apiBase}/cdn/processed/anime/`)).toBe(true);
    expect(stream.sources[0].url).toContain('/master.m3u8');
    expect(stream.tracks).toHaveLength(2);
    expect(stream.tracks.find((track: any) => track.default)?.language).toBe('en');
    expect(stream.audio).toHaveLength(2);
    expect(stream.audio.find((track: any) => track.default)?.language).toBe('ja');
    expect(stream.qualities.map((item: any) => item.quality)).toEqual(['360p', '480p', '720p']);
    expect(stream.poster).toContain('/thumbnails/poster.jpg');
    expect(stream.storyboard).toContain('/thumbnails/storyboard.vtt');

    const serversResponse = await api(`/api/v1/episodes/${episodeId}/servers`);
    expect(serversResponse.status).toBe(200);
    const servers = (await serversResponse.json()) as any;
    expect(servers.servers).toEqual([
      { id: 'kowaii', name: 'Kowaii', type: 'hls', available: true, default: true },
    ]);

    const episodeResponse = await api(`/api/v1/episodes/${episodeId}`);
    expect(episodeResponse.status).toBe(200);
    const episodeBody = (await episodeResponse.json()) as any;
    expect(episodeBody.episode).toMatchObject({
      id: episodeId,
      animeId,
      seasonNumber: 1,
      episodeNumber: 1,
      status: 'completed',
    });
    expect(episodeBody.episode.qualities).toHaveLength(3);

    const subtitlesResponse = await api(`/api/v1/episodes/${episodeId}/subtitles`);
    expect(subtitlesResponse.status).toBe(200);
    const subtitles = (await subtitlesResponse.json()) as any;
    expect(subtitles.tracks).toHaveLength(2);
    expect(subtitles.tracks.find((track: any) => track.default)?.url).toMatch(/\.vtt$/);
    expect(subtitles.unsupported).toEqual([]);
  });

  it('serves HLS master, media playlists, byte ranges, subtitles, posters and storyboards over the CDN route', async () => {
    const stream = (await (await api(`/api/v1/episodes/${episodeId}/stream`)).json()) as any;
    const masterUrl = stream.sources[0].url as string;
    const masterResponse = await fetch(masterUrl);
    expect(masterResponse.status).toBe(200);
    expect(masterResponse.headers.get('content-type')).toContain('application/vnd.apple.mpegurl');
    const master = await masterResponse.text();
    expect(master).toContain('#EXTM3U');

    for (const quality of ['360p', '480p', '720p']) {
      const playlistUrl = new URL(`${quality}/index.m3u8`, masterUrl).href;
      const playlistResponse = await fetch(playlistUrl);
      expect(playlistResponse.status).toBe(200);
      const playlist = await playlistResponse.text();
      expect(playlist).toContain('#EXT-X-ENDLIST');
      const segment = playlist
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line && !line.startsWith('#'));
      expect(segment).toBeTruthy();
      const segmentUrl = new URL(segment!, playlistUrl).href;
      const segmentResponse = await fetch(segmentUrl, { headers: { Range: 'bytes=0-1023' } });
      expect(segmentResponse.status).toBe(206);
      expect(segmentResponse.headers.get('content-type')).toContain('video/mp2t');
      expect(segmentResponse.headers.get('content-range')).toMatch(/^bytes 0-1023\/\d+$/);
      const bytes = new Uint8Array(await segmentResponse.arrayBuffer());
      expect(bytes.byteLength).toBe(1024);
      expect(bytes[0]).toBe(0x47); // MPEG-TS sync byte
    }

    for (const audio of stream.audio) {
      const playlistUrl = new URL(`audio/${audio.groupId}/index.m3u8`, masterUrl).href;
      const response = await fetch(playlistUrl);
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('#EXT-X-ENDLIST');
    }

    const subtitleResponse = await fetch(stream.tracks[0].url);
    expect(subtitleResponse.status).toBe(200);
    expect(subtitleResponse.headers.get('content-type')).toContain('text/vtt');
    const subtitle = await subtitleResponse.text();
    expect(subtitle.startsWith('WEBVTT')).toBe(true);
    expect(subtitle).toContain('English subtitle');

    const posterResponse = await fetch(stream.poster);
    expect(posterResponse.status).toBe(200);
    expect(posterResponse.headers.get('content-type')).toContain('image/jpeg');
    const poster = new Uint8Array(await posterResponse.arrayBuffer());
    expect([poster[0], poster[1], poster[2]]).toEqual([0xff, 0xd8, 0xff]);

    const storyboardResponse = await fetch(stream.storyboard);
    expect(storyboardResponse.status).toBe(200);
    const storyboard = await storyboardResponse.text();
    expect(storyboard.startsWith('WEBVTT')).toBe(true);
    expect(storyboard).toContain('#xywh=');
    const spriteRef = /sprite_\d{3}\.jpg/.exec(storyboard)?.[0];
    expect(spriteRef).toBeTruthy();
    const spriteResponse = await fetch(new URL(spriteRef!, stream.storyboard).href);
    expect(spriteResponse.status).toBe(200);
    expect(spriteResponse.headers.get('content-type')).toContain('image/jpeg');
  });

  it('serves anime search, details and completed episode lists', async () => {
    const searchResponse = await api('/api/v1/search?q=test');
    expect(searchResponse.status).toBe(200);
    const search = (await searchResponse.json()) as any;
    expect(search.items).toHaveLength(1);
    expect(search.items[0]).toMatchObject({ id: animeId, title: 'Test Anime', availableEpisodeCount: 1 });

    const animeResponse = await api(`/api/v1/anime/${animeId}`);
    expect(animeResponse.status).toBe(200);
    const anime = (await animeResponse.json()) as any;
    expect(anime.anime.seasons).toHaveLength(1);
    expect(anime.anime.seasons[0].seasonNumber).toBe(1);
    expect(anime.anime.seasons[0].episodes).toHaveLength(1);
    expect(anime.anime.seasons[0].episodes[0].id).toBe(episodeId);

    const episodesResponse = await api(`/api/v1/anime/${animeId}/episodes?season=1`);
    expect(episodesResponse.status).toBe(200);
    const episodes = (await episodesResponse.json()) as any;
    expect(episodes.count).toBe(1);
    expect(episodes.episodes[0].episodeNumber).toBe(1);
  });

  it('protects admin routes and exposes scan, jobs, health and reprocess endpoints', async () => {
    const unauthorized = await api('/api/v1/admin/jobs');
    expect(unauthorized.status).toBe(401);
    const wrongSecret = await api('/api/v1/admin/jobs', { headers: { Authorization: 'Bearer definitely-wrong' } });
    expect(wrongSecret.status).toBe(401);
    const xApiKey = await api('/api/v1/admin/jobs', { headers: { 'X-API-Key': TEST_API_SECRET } });
    expect(xApiKey.status).toBe(200);

    const jobsResponse = await api('/api/v1/admin/jobs?limit=10', {
      headers: { Authorization: `Bearer ${TEST_API_SECRET}` },
    });
    expect(jobsResponse.status).toBe(200);
    const jobs = (await jobsResponse.json()) as any;
    expect(jobs.jobs.length).toBeGreaterThan(0);
    expect(jobs.jobs[0].status).toBe('completed');
    expect(jobs.jobs[0].logs.length).toBeGreaterThan(0);
    expect(jobs.jobs[0].episode.id).toBe(episodeId);

    const healthResponse = await api('/api/v1/admin/health', {
      headers: { Authorization: `Bearer ${TEST_API_SECRET}` },
    });
    expect(healthResponse.status).toBe(200);
    const health = (await healthResponse.json()) as any;
    expect(health.success).toBe(true);
    expect(health.health.checks.ffmpeg.ok).toBe(true);
    expect(health.health.checks.ffprobe.ok).toBe(true);
    expect(health.health.checks.storage.ok).toBe(true);
    expect(health.health.episodes.completed).toBe(1);

    const scanResponse = await adminPost('/api/v1/admin/scan');
    expect(scanResponse.status).toBe(200);
    const scan = (await scanResponse.json()) as any;
    expect(scan.scan.unchanged).toBe(1);

    const reprocessResponse = await adminPost(`/api/v1/admin/episodes/${episodeId}/reprocess`);
    expect(reprocessResponse.status).toBe(202);
    const reprocess = (await reprocessResponse.json()) as any;
    expect(reprocess.job.status).toBe('queued');
    const completed = await waitForCompletion(episodeId);
    expect(completed.status).toBe('completed');
  });

  it('marks duplicate episode mappings as needs_review without touching the playable episode', async () => {
    await ctx.storage.copyObject(ORIGINAL_KEY, DUPLICATE_KEY, { contentType: 'video/x-matroska' });
    const scan = await ctx.scanner.scan('manual');
    expect(scan.discovered).toBe(1);
    expect(scan.needsReview).toBe(1);
    const duplicate = await ctx.repository.findSourceByKey(DUPLICATE_KEY);
    expect(duplicate?.status).toBe('needs_review');
    expect(duplicate?.reviewReason).toContain('Duplicate episode mapping');
    const episode = await ctx.repository.findEpisodeById(episodeId);
    expect(episode?.status).toBe('completed');
    expect(episode?.sourceAssetId).not.toBe(duplicate?.id);
  });

  it('reprocesses a changed source, prunes stale qualities and remains idempotent', async () => {
    const replacement = path.join(ctx.root, 'fixture-360p.mkv');
    await generateSampleMkv(replacement, { width: 640, height: 360, durationSeconds: 3 });
    await ctx.storage.uploadFile(ORIGINAL_KEY, replacement, { contentType: 'video/x-matroska' });
    const changedScan = await ctx.scanner.scan('manual');
    expect(changedScan.changed).toBe(1);
    expect(changedScan.queued).toBe(1);
    await waitForCompletion(episodeId);

    const episode = await ctx.repository.findEpisodeById(episodeId);
    expect(episode?.qualities.map((item) => item.quality)).toEqual(['360p']);
    const prefix = `processed/anime/${animeId}/${episodeId}`;
    expect((await ctx.storage.listObjects(`${prefix}/480p/`)).length).toBe(0);
    expect((await ctx.storage.listObjects(`${prefix}/720p/`)).length).toBe(0);
    expect((await ctx.storage.listObjects(`${prefix}/360p/`)).length).toBeGreaterThan(0);

    const stream = (await (await api(`/api/v1/episodes/${episodeId}/stream`)).json()) as any;
    expect(stream.qualities.map((item: any) => item.quality)).toEqual(['360p']);
    const masterResponse = await fetch(stream.sources[0].url);
    const master = await masterResponse.text();
    expect(master).toContain('360p/index.m3u8');
    expect(master).not.toContain('720p/index.m3u8');

    const stableScan = await ctx.scanner.scan('manual');
    expect(stableScan.changed).toBe(0);
    expect(stableScan.queued).toBe(0);
    expect(stableScan.discovered).toBe(0);
    const sources = await ctx.repository.countSourcesByStatus();
    const episodes = await ctx.repository.countEpisodesByStatus();
    expect(sources.completed).toBe(1);
    expect(sources.needs_review).toBe(1);
    expect(episodes.completed).toBe(1);
  });
});