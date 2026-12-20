# Kowaii

Anime embed platform: upload episodes to Cloudflare R2, they are converted to adaptive HLS (multi-audio, subtitles, thumbnails), and a ready-made player is embedded with an `<iframe>`.

```
 you ──upload──▶ R2 (anime/…)            Vercel (free)                     GitHub Actions (free)
                    ▲                    ├─ static: landing page + player   └─ npm run worker:once
                    │ HLS, subtitles     ├─ /s-1/<anilist>/<ep>/<sub|dub>      scan R2 → ffmpeg → upload
 viewer ◀── cdn.kowaii.bond (R2) ◀──┐    ├─ /api/v1/*  (Fastify)
                                    └────┴─ Postgres (Neon, free) = data + job queue
```

* **Frontend**: your old optimized player and landing page live in `public/` unchanged, apart from two fixes (consistent asset paths, and `public/runtime.js` replacing the old opaque `vendor.js` handshake).
* **Backend**: `src/` (Fastify + Prisma). On Vercel it runs as one serverless function (`api/index.ts`). There is no Redis; the job queue is the `ProcessingJob` table.
* **Conversion** needs FFmpeg for many minutes, which Vercel cannot do. It runs in a GitHub Actions workflow (`.github/workflows/worker.yml`) or on your own PC with `npm run worker:once`.

**Domains:** this project is served at `api.kowaii.bond`; your main site `kowaii.bond` just embeds the player in an iframe.

**Setup:** see [DEPLOYMENT.md](DEPLOYMENT.md) (agent runbook) or [docs/deployment-manual.md](docs/deployment-manual.md).

## Embed URLs

| URL | Meaning |
| --- | --- |
| `/s-1/<anilistId>/<episode>/<sub\|dub>` | AniList id |
| `/s-2/<malId>/<episode>/<sub\|dub>` | MyAnimeList id |

Query options used by the player: `autostart=1`, `ts=<seconds>`. The player only renders inside an `<iframe>` (opened directly it shows the "file not found" page, as before). `/embed-api.js` is the host-page SDK (`createPlayerClient`); the landing page documents it.

A season needs an AniList or MAL id before these URLs work. New anime are linked automatically when the title exactly matches an AniList TV entry (season 1 only). Anything else:

```bash
curl -X POST https://YOUR-APP.vercel.app/api/v1/admin/seasons/se_xxxxxxxxxxxxxxxx/link \
  -H "Authorization: Bearer $API_SECRET" -H "content-type: application/json" \
  -d '{"anilistId":101921,"malId":37999}'
curl https://YOUR-APP.vercel.app/api/v1/admin/seasons/unlinked -H "Authorization: Bearer $API_SECRET"
```

## API

Public (`/api/v1`): `GET /search`, `GET /anime/:animeId`, `GET /anime/:animeId/episodes`, `GET /episodes/:episodeId`, `GET /episodes/:episodeId/stream` (what the player uses), `GET /healthz`.

Admin (Bearer `API_SECRET`): `POST /admin/scan`, `POST /admin/worker/wake`, `GET /admin/jobs`, `GET /admin/health`, `POST /admin/episodes/:episodeId/reprocess`, `GET /admin/seasons/unlinked`, `POST /admin/seasons/:seasonId/link`, `POST /admin/seasons/autolink`.
Full R2 layout and filename rules: [docs/legacy-readme.md](docs/legacy-readme.md).

## Local development

```bash
cp .env.example .env      # STORAGE_DRIVER=local, QUEUE_DRIVER=inline for a no-service setup
npm ci && npm test        # 126 tests, includes real FFmpeg conversions
npm run dev               # API + static site on :3000
npm run test:player       # headless-Chromium check of the real player (set CHROMIUM_PATH)
```

## Known gaps in the supplied frontend

* The zip did not contain two optional lazy chunks: Chromecast (`google-cast-*.js`) and the Anime4K upscaler (`anime4k-renderer-*.js`). The player works without them; those two buttons will not function until you copy the files into `public/assets/`.
* ASS font attachments inside MKVs are not extracted, so styled subtitles use fallback fonts.
