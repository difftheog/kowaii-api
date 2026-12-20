import { describe, expect, it } from 'vitest';
import { DbJobQueue } from '../src/jobs/db-queue';
import { DbJobRunner } from '../src/jobs/db-runner';
import { normalizeTitle, AniListLinker } from '../src/modules/discovery/anilist';
import { animeIdFor, episodeIdFor, newJobId, seasonIdFor } from '../src/utils/ids';
import { createTestContext } from './helpers';

async function seed(ctx: Awaited<ReturnType<typeof createTestContext>>, title = 'Queue Show') {
  const slug = title.toLowerCase().replace(/\s+/g, '-');
  const anime = await ctx.repository.createAnimeIfAbsent({ id: animeIdFor(slug), title, slug });
  const season = await ctx.repository.createSeasonIfAbsent({ id: seasonIdFor(anime.id, 1), animeId: anime.id, number: 1 });
  const { episode } = await ctx.repository.createEpisodeIfAbsent({
    id: episodeIdFor(anime.id, 1, 1),
    animeId: anime.id,
    seasonId: season.id,
    episodeNumber: 1,
    title: null,
    sourceAssetId: 'src_0000000000000001',
    status: 'queued',
  });
  const job = await ctx.repository.createJob({
    id: newJobId(),
    episodeId: episode.id,
    sourceAssetId: episode.sourceAssetId,
    maxAttempts: 2,
    reason: 'test',
  });
  return { anime, season, episode, job };
}

describe('database job queue', () => {
  it('claims a queued job exactly once and honours availableAt', async () => {
    const ctx = await createTestContext({ listen: false });
    try {
      const { job } = await seed(ctx);
      const first = await ctx.repository.claimNextJob('a', new Date());
      expect(first?.id).toBe(job.id);
      expect(first?.status).toBe('downloading');
      expect(await ctx.repository.claimNextJob('b', new Date())).toBeNull();
      await ctx.repository.requeueJob(job.id, new Date(Date.now() + 60_000));
      expect(await ctx.repository.claimNextJob('b', new Date())).toBeNull();
      expect((await ctx.repository.claimNextJob('b', new Date(Date.now() + 61_000)))?.id).toBe(job.id);
      const counts = await new DbJobQueue(ctx.repository).getCounts();
      expect(counts.active).toBe(1);
    } finally {
      await ctx.close();
    }
  });

  it('recovers jobs whose runner stopped heartbeating', async () => {
    const ctx = await createTestContext({ listen: false });
    try {
      const { job, episode } = await seed(ctx);
      await ctx.repository.claimNextJob('dead', new Date());
      await ctx.repository.updateJob(job.id, { attempt: 1 });
      const result = await ctx.repository.recoverStaleJobs(new Date(Date.now() + 1_000), new Date());
      expect(result).toEqual({ requeued: 1, failed: 0 });
      expect((await ctx.repository.findJobById(job.id))?.status).toBe('queued');
      expect((await ctx.repository.findEpisodeById(episode.id))?.status).toBe('queued');
      // Last attempt used up: fails instead of looping forever.
      await ctx.repository.claimNextJob('dead', new Date());
      await ctx.repository.updateJob(job.id, { attempt: 2 });
      const second = await ctx.repository.recoverStaleJobs(new Date(Date.now() + 1_000), new Date());
      expect(second).toEqual({ requeued: 0, failed: 1 });
      expect((await ctx.repository.findEpisodeById(episode.id))?.status).toBe('failed');
    } finally {
      await ctx.close();
    }
  });

  it('runner retries a failing job then marks it failed', async () => {
    const ctx = await createTestContext({ listen: false });
    try {
      const { job } = await seed(ctx);
      const failing = { run: async () => { throw new Error('boom'); } } as unknown as import('../src/jobs/processor').EpisodeProcessor;
      const runner = new DbJobRunner(ctx.repository, failing, ctx.config, ctx.logger);
      // JOB_BACKOFF_MS=0 in tests: attempt 1 fails and is retried, attempt 2 fails for good.
      const summary = await runner.run({ maxMs: 5_000 });
      expect(summary).toMatchObject({ processed: 2, retried: 1, failed: 1 });
      expect(await runner.run({ maxMs: 5_000 })).toMatchObject({ processed: 0 });
      const final = await ctx.repository.findJobById(job.id);
      expect(final).toMatchObject({ status: 'failed', attempt: 2 });
    } finally {
      await ctx.close();
    }
  });
});

describe('AniList auto-link', () => {
  it('links only an exact TV title match', async () => {
    const ctx = await createTestContext({ listen: false });
    try {
      const { season } = await seed(ctx, 'Exact Match');
      const body = (media: unknown[]) => async () =>
        new Response(JSON.stringify({ data: { Page: { media } } }), { status: 200 });
      const media = (id: number, format: string, romaji: string) => ({
        id, idMal: id + 1, format, title: { romaji, english: null, native: null }, synonyms: [],
      });
      const miss = new AniListLinker(ctx.repository, ctx.logger, body([media(1, 'TV', 'Exact Match Season 2')]));
      expect(await miss.linkMissing()).toEqual({ checked: 1, linked: 0 });
      const movie = new AniListLinker(ctx.repository, ctx.logger, body([media(2, 'MOVIE', 'Exact Match')]));
      expect((await movie.linkMissing()).linked).toBe(0);
      const hit = new AniListLinker(ctx.repository, ctx.logger, body([media(3, 'TV', 'EXACT  match!')]));
      expect((await hit.linkMissing()).linked).toBe(1);
      const linked = await ctx.repository.findSeasonByExternalId('anilist', 3);
      expect(linked?.season.id).toBe(season.id);
      expect(linked?.season.malId).toBe(4);
    } finally {
      await ctx.close();
    }
  });

  it('normalises titles', () => {
    expect(normalizeTitle('  Kaguya-sama: Love is War! ')).toBe('kaguya sama love is war');
  });
});
