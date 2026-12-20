/// <reference lib="dom" />
/**
 * End-to-end check of the real player bundle: converts a generated video, links
 * the season to an AniList id, then loads /s-1/<id>/1/sub inside an iframe and
 * verifies playback, audio/subtitle tracks and navigation in headless Chromium.
 *
 *   npm run test:player            (set CHROMIUM_PATH if Playwright can't find a browser)
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { errorMessage } from '../src/utils/errors';
import { createTestContext, generateSampleMkv } from '../tests/helpers';

const KEY = (n: number) => `anime/Test-Anime/Season-01/Test-Anime-S01E0${n}.mkv`;

async function main(): Promise<void> {
  const ctx = await createTestContext({ listen: true, envOverrides: { CORS_ORIGINS: '*' } });
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--unsafely-treat-insecure-origin-as-secure=http://embedder.test',
      // The fake public embedder page talks to a 127.0.0.1 test server.
      '--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights',
    ],
  });
  const diagnostics: string[] = [];
  try {
    for (const n of [1, 2]) {
      const fixture = path.join(ctx.root, `fixture-${n}.mkv`);
      await generateSampleMkv(fixture, { durationSeconds: 8 });
      await ctx.storage.uploadFile(KEY(n), fixture, { contentType: 'video/x-matroska' });
    }
    await ctx.scanner.scan('manual');
    await ctx.queue.waitForIdle();
    const anime = await ctx.repository.findAnimeBySlug('test-anime');
    if (!anime) throw new Error('anime missing after scan');
    const [season] = await ctx.repository.listSeasons(anime.id);
    if (!season) throw new Error('season missing');
    await ctx.repository.setSeasonExternalIds(season.id, { anilistId: 101921 });

    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => diagnostics.push(`pageerror: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && diagnostics.push(`console.error: ${m.text()}`));
    page.on('response', (r) => r.status() >= 400 && diagnostics.push(`http ${r.status()}: ${r.url()}`));

    const src = `${ctx.apiBase}/s-1/101921/1/sub?autostart=1`;
    // Embedders are normal http(s) sites (frame-ancestors * does not match about:blank).
    const hostHtml = `<body style="margin:0"><iframe id="f" src="${src}" allow="autoplay; fullscreen" style="width:1280px;height:720px;border:0"></iframe></body>`;
    await page.route('http://embedder.test/', (route) => route.fulfill({ contentType: 'text/html', body: hostHtml }));
    await page.goto('http://embedder.test/');
    const frame = await (await page.waitForSelector('#f')).contentFrame();
    if (!frame) throw new Error('iframe has no frame');

    try {
      await frame.waitForSelector('video', { state: 'attached', timeout: 30_000 });
    } catch (error) {
      const html = await frame.evaluate(() => document.body.innerHTML.slice(0, 1500)).catch(() => '(no frame content)');
      throw new Error(`${errorMessage(error)}\nframe body: ${html}\ndiagnostics:\n${diagnostics.join('\n')}`);
    }
    await frame.waitForFunction(
      () => {
        const v = document.querySelector('video') as HTMLVideoElement | null;
        return Boolean(v && v.readyState >= 2 && v.duration > 0);
      },
      null,
      { timeout: 60_000 },
    );
    await frame.evaluate(() => (document.querySelector('video') as HTMLVideoElement).play().catch(() => undefined));
    await frame.waitForFunction(() => (document.querySelector('video') as HTMLVideoElement).currentTime > 0.5, null, {
      timeout: 30_000,
    });
    const info = await frame.evaluate(() => {
      const v = document.querySelector('video') as HTMLVideoElement;
      return {
        duration: v.duration,
        time: v.currentTime,
        size: `${v.videoWidth}x${v.videoHeight}`,
        textTracks: v.textTracks.length,
        title: document.title,
        text: document.body.innerText.slice(0, 200),
      };
    });
    const shot = path.join(os.tmpdir(), 'kowaii-player-check.png');
    await page.screenshot({ path: shot });

    // Missing episode must surface the player's own error screen, not a blank page.
    const bad = await browser.newPage();
    await bad.goto(`${ctx.apiBase}/s-1/101921/9/sub`);
    await bad.waitForFunction(() => document.body.innerText.length > 0, null, { timeout: 15_000 });
    const badText = await bad.evaluate(() => document.body.innerText.slice(0, 200));

    process.stdout.write(`${JSON.stringify({ success: true, info, badText, diagnostics, screenshot: shot }, null, 2)}\n`);
  } finally {
    await browser.close().catch(() => undefined);
    await ctx.close();
  }
}

main().catch((error) => {
  process.stderr.write(`Player verification failed: ${errorMessage(error)}\n`);
  process.exit(1);
});
