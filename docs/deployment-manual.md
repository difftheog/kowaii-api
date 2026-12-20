# Deploying on Vercel (free)

You need free accounts at **Vercel**, **Neon** (Postgres), **GitHub** and **Cloudflare** (R2 bucket you already have). No VM and no credit card beyond what R2 itself asks for.

## What runs where

| Piece | Host | Why |
| --- | --- | --- |
| Landing page, player files, API | Vercel | Cheap request/response work |
| Database and job queue | Neon Postgres | Vercel has no persistent disk or Redis |
| Video files | Cloudflare R2 + `cdn.kowaii.bond` | Video never goes through Vercel |
| FFmpeg conversion | GitHub Actions (or your PC) | Needs minutes to hours of CPU; Vercel functions time out |

Vercel's Hobby plan is for personal, non-commercial use.

## 1. Database (Neon)

Create a project at neon.tech. Copy two connection strings from the dashboard:

* **Pooled** (host contains `-pooler`) → `DATABASE_URL`, append `&pgbouncer=true&connection_limit=1`
* **Direct** → `DIRECT_URL`

Your old dump is in `backups/` of the zip you sent (not included here). To keep existing data: `pg_restore --no-owner --no-acl -d "<DIRECT_URL>" <dump>` **before** the first deploy, then deploy (the new migration adds the new columns).

## 2. Vercel

1. Push this folder to a GitHub repo.
2. Vercel → *Add New Project* → import it. Framework preset: *Other* (vercel.json sets everything).
3. Environment variables (Production): `DATABASE_URL`, `DIRECT_URL`, `API_SECRET` (`openssl rand -hex 32`), `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `CDN_BASE_URL`. Everything else has defaults; see `.env.example`.
4. Deploy. Production builds run `prisma migrate deploy` against `DIRECT_URL`; previews skip migrations.
5. Check `https://<project>.vercel.app/healthz` and `https://<project>.vercel.app/`.

6. Vercel → Settings → Domains → add **`api.kowaii.bond`**. This project is the API and embed host only; your main site `kowaii.bond` stays where it is and shows the videos by putting an `<iframe src="https://api.kowaii.bond/s-1/<anilistId>/1/sub">` on its pages.
   In Cloudflare DNS add `CNAME api → cname.vercel-dns.com` and set it to **DNS only** (grey cloud) so Vercel can issue the certificate.
   The landing page at `https://api.kowaii.bond/` is the embed docs and URL generator for you; it fills in `api.kowaii.bond` automatically. Viewers of `kowaii.bond` never see it.

## 3. R2 CORS

On the R2 bucket allow `GET`/`HEAD` from `https://api.kowaii.bond` (the origin of the player page, which is what fetches video and subtitles) and from `https://<project>.vercel.app` if you test there. `https://kowaii.bond` only needs to be listed if its own JavaScript fetches from the CDN. Subtitles and HLS are fetched by the player page, so its origin must be allowed.

## 4. Worker (GitHub Actions)

In the repo: *Settings → Secrets and variables → Actions*, add: `DATABASE_URL`, `DIRECT_URL`, `API_SECRET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `CDN_BASE_URL` (same values as Vercel; use the direct URL for `DATABASE_URL` here if you like).

The workflow runs every 6 hours, on demand, and when the API wakes it. To wake it automatically after `POST /admin/scan`, add to **Vercel** env: `WORKER_GITHUB_REPO=owner/repo` and `WORKER_GITHUB_TOKEN` (fine-grained token, only this repo, *Actions: Read and write*).

Limits to know: a 1080p episode takes roughly 10-40 minutes on a 2-4 core runner. Public repos get unlimited Actions minutes; private repos get 2,000/month. A run stops starting new jobs after 5 hours; a killed run is recovered automatically 15 minutes later.

**Alternative:** run `npm run worker:once` on your own PC (needs Node 22, FFmpeg and the same variables in `.env`).

## 5. Daily use

1. Upload to R2 under `anime/<Show>/Season-01/<Show>-S01E01.mkv` (rules in `docs/legacy-readme.md`).
2. `curl -X POST https://<app>/api/v1/admin/scan -H "Authorization: Bearer $API_SECRET"` (wakes the worker).
3. When converted, embed `https://<app>/s-1/<anilistId>/1/sub` (link ids first if needed; see README).

## Troubleshooting

* `/healthz` 503 or `STARTUP_FAILED`: a missing/invalid environment variable; the function log names it.
* Prisma "engine not found" on Vercel: redeploy with *Clear build cache*; `binaryTargets` already includes `rhel-openssl-3.0.x`.
* Player shows "file not found" when opened directly: expected, it only renders inside an iframe.
* Episode stuck `queued`: the worker has not run; open *Actions → kowaii-worker → Run workflow*.
