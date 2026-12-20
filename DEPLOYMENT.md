# Kowaii deployment runbook (for an AI agent)

You are an AI agent (OpenCode with a browser extension) deploying this project for its owner. Follow the phases in order. Every phase ends with a **Verify** step; do not continue until it passes. Be literal with names and values.

## 0. Facts about the project

* **What it is:** an embed API + player for **Hindi anime only** (Hindi audio is the default; `DEFAULT_AUDIO_LANGUAGE=hi`).
* **Domains:** this project is deployed to **`https://api.kowaii.bond`**. The owner's main site `https://kowaii.bond` is separate, is *not* part of this deployment, and shows videos by embedding `https://api.kowaii.bond/s-1/<anilistId>/<episode>/dub` in an `<iframe>`.
* **Hosting (all free tiers, no VM):**
  * Vercel (Hobby): static player + landing page + API (`api/index.ts`, rewrites in `vercel.json`).
  * Neon: PostgreSQL (data and the job queue; there is no Redis).
  * Cloudflare R2 (already exists): original uploads and converted HLS, public at `https://cdn.kowaii.bond`.
  * GitHub Actions: FFmpeg conversion (`.github/workflows/worker.yml`). Vercel cannot run FFmpeg.
* **Code is already finished and tested.** Do not rewrite it. Only deploy and configure. If something fails, diagnose with the Troubleshooting table in section 10 before changing code, and report any code change to the owner.

## 1. Ground rules

1. **Secrets:** never print a secret in chat or logs after collecting it, never commit one, never put one in a URL. Keep collected values in `./.env.deploy` (it is git-ignored by `.env.*`). Show only the last 4 characters when confirming.
2. **Ask the owner** (one short message listing everything you need) whenever you hit: a login, 2FA, CAPTCHA, a payment/credit-card prompt, an email verification, or a value only the owner has. Do not try to bypass any of these. Wait for the answer.
3. **Never enter payment details.** If a service asks for a card on a free plan, stop and ask. Stay on free plans: Vercel *Hobby*, Neon *Free*, GitHub *Free*.
4. **Prefer CLI over clicking** (`git`, `gh`, `openssl`, `curl`, `aws`) and use the browser only for dashboards. After each browser step, confirm the result on screen (a green check, the value present) before moving on.
5. **Do not delete or overwrite** anything in the R2 bucket, an existing Vercel project, or an existing database without the owner's explicit yes.
6. Keep a short log of what you did and every URL you created; the final report (section 11) uses it.

## 2. Collect inputs from the owner (ask once)

Ask for all of these in a single message, mark optional ones:

| Input | Notes |
| --- | --- |
| GitHub username, and whether the repo should be **public** or **private** | Public = unlimited free Actions minutes. Private = 2,000 min/month, which is about 50-100 episodes. Recommend public only if they are comfortable with the code being visible (it contains no secrets). |
| Permission to log in on their behalf in the browser, or they log in themselves when you ask | Vercel, Neon and GitHub can all use "Continue with GitHub". |
| Cloudflare **R2** values: Account ID, Access Key ID, Secret Access Key, bucket name (default `kowaii-videos`) | The key must be scoped to that bucket with *Object Read & Write*. Public domain is `https://cdn.kowaii.bond` (confirm). |
| Access to **Cloudflare DNS** for `kowaii.bond` | Needed to add `api.kowaii.bond`. |
| (Optional) one test video | Any short Hindi-dubbed episode, named per section 8. |

Write the answers to `./.env.deploy` as `KEY=value` lines (`R2_ACCOUNT_ID=…`, etc.).

## 3. Preflight (local)

```bash
node -v            # must be >= 22
git --version && openssl version && curl --version | head -1
gh --version       # optional; if missing, create the repo in the browser
```
In the project folder:
```bash
npm ci --no-audit --no-fund
npm test           # expect: 10 files, 126 tests passed
```
**Verify:** all tests pass. (`npm run typecheck` may need `npx prisma generate` first; do that if types fail with "no exported member 'Anime'".)

Generate the admin secret and keep it:
```bash
echo "API_SECRET=$(openssl rand -hex 32)" >> .env.deploy
```

## 4. GitHub repository

```bash
git init -b main && git add -A && git commit -m "Kowaii on Vercel"
gh repo create <user>/kowaii-api --<public|private> --source . --push
```
(No `gh`: create an empty repo at github.com/new in the browser, then `git remote add origin … && git push -u origin main`.)

**Verify:** the repo page shows `api/`, `public/`, `src/`, `vercel.json` and `.github/workflows/worker.yml`, and **no** `.env.deploy` file.

## 5. Neon database

1. Browser: https://neon.tech → sign up / log in → **Create project**. Name `kowaii`, Postgres 16 or newer, choose the region nearest the owner's viewers (e.g. `aws-ap-south-1` Mumbai for India, else Singapore).
2. On the project dashboard click **Connect**. Copy two strings:
   * Toggle **Connection pooling ON** → copy → this is the pooled string (host contains `-pooler`).
   * Toggle it **OFF** → copy → this is the direct string.
3. Save to `.env.deploy`:
   * `DATABASE_URL=<pooled string>` and make sure it ends with `?sslmode=require&pgbouncer=true&connection_limit=1` (if it already has `?sslmode=require`, append `&pgbouncer=true&connection_limit=1`).
   * `DIRECT_URL=<direct string>` (ending `?sslmode=require`).

**Verify (migrations apply):**
```bash
set -a; . ./.env.deploy; set +a
npx prisma migrate deploy      # expect "All migrations have been successfully applied"
```
If the owner has an older database dump to restore, ask before running `pg_restore --no-owner --no-acl -d "$DIRECT_URL" <dump>`, and do it **before** `migrate deploy`.

## 6. Vercel

1. Browser: https://vercel.com → log in with GitHub → **Add New… → Project** → import `kowaii-api`. Framework Preset: **Other**. Leave Build/Output settings alone (`vercel.json` sets them). Plan must be **Hobby**.
2. Before pressing Deploy, open **Environment Variables** and add these for **Production** (and Preview if offered). Values come from `.env.deploy`; paste, do not retype:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | pooled Neon string |
| `DIRECT_URL` | direct Neon string |
| `API_SECRET` | the generated secret |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | from the owner |
| `CDN_BASE_URL` | `https://cdn.kowaii.bond` |
| `STORAGE_DRIVER` | `r2` |
| `QUEUE_DRIVER` | `db` |
| `DEFAULT_AUDIO_LANGUAGE` | `hi` |
| `DEFAULT_SUBTITLE_LANGUAGE` | `hi` |
| `CORS_ORIGINS` | `https://kowaii.bond,https://www.kowaii.bond` |

3. Click **Deploy**. Production builds run `prisma generate` and `prisma migrate deploy`.
4. **Settings → Domains → Add** `api.kowaii.bond`. Vercel shows the DNS record to create (normally `CNAME api → cname.vercel-dns.com`).
5. Cloudflare dashboard → `kowaii.bond` → **DNS → Add record**: Type `CNAME`, Name `api`, Target as shown by Vercel, **Proxy status: DNS only (grey cloud)**. Back in Vercel wait for the domain to show **Valid Configuration** (can take a few minutes; click Refresh).

**Verify:**
```bash
curl -s https://api.kowaii.bond/healthz            # JSON with "status":"ok" (or "degraded" before any data; never a 5xx page)
curl -s -o /dev/null -w "%{http_code}\n" https://api.kowaii.bond/                      # 200 (landing page)
curl -s -o /dev/null -w "%{http_code}\n" https://api.kowaii.bond/assets/kowaii-player-entry.js   # 200
curl -s https://api.kowaii.bond/api/v1/admin/health -H "Authorization: Bearer $API_SECRET"     # JSON, database ok
curl -s -o /dev/null -w "%{http_code}\n" https://api.kowaii.bond/api/v1/admin/health           # 401 without the secret
```
If a command returns a Vercel 404 for `/healthz` or `/api/...`, check Deployments → the build log shows `api/index.ts` was built as a Function; if not, see Troubleshooting.

## 7. R2 CORS (browser: Cloudflare → R2 → the bucket → Settings → CORS policy)

Replace the policy with exactly:
```json
[
  {
    "AllowedOrigins": ["https://api.kowaii.bond", "https://kowaii.bond", "https://www.kowaii.bond"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges", "Content-Type", "ETag"],
    "MaxAgeSeconds": 86400
  }
]
```
Also confirm `cdn.kowaii.bond` is listed under **Settings → Custom Domains** for this bucket and shows *Active*. (If it exists already from the old setup, leave it.)

## 8. GitHub Actions worker (does the FFmpeg conversion)

1. Repo → **Settings → Secrets and variables → Actions → New repository secret**, create each (same values as Vercel): `DATABASE_URL`, `DIRECT_URL`, `API_SECRET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `CDN_BASE_URL`.
   * Or with the CLI, without echoing values: `gh secret set NAME --body "$VALUE"`.
   * Hindi defaults (`DEFAULT_AUDIO_LANGUAGE=hi`) are already set in the workflow file; nothing to add.
2. **Let the API wake the worker automatically.** Create a fine-grained token: GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens → Generate**. Name `kowaii-worker-wake`, expiry 1 year, **Only select repositories → kowaii-api**, permission **Actions: Read and write** (nothing else). Add to Vercel (Production) env: `WORKER_GITHUB_REPO=<user>/kowaii-api`, `WORKER_GITHUB_TOKEN=<token>`. **Redeploy** (Deployments → ⋯ → Redeploy) so the variables take effect. Store the token only in `.env.deploy` and Vercel.
3. Actions tab → *kowaii-worker* → **Run workflow** once.

**Verify:** the run finishes green, its log ends with a `{"runner":{…}}` JSON line (with an empty bucket, `processed: 0` is correct).

## 9. End-to-end test with a real Hindi video

Naming (anything else goes to `needs_review`): `anime/<Show Name>/Season-01/<Show Name>-S01E01.mkv`. The audio track must be tagged Hindi (`hin`), otherwise the player falls back to the first track. If needed:
```bash
mkvpropedit file.mkv --edit track:a1 --set language=hin
```
Upload (R2 S3 API):
```bash
export AWS_ACCESS_KEY_ID=$R2_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY=$R2_SECRET_ACCESS_KEY AWS_DEFAULT_REGION=auto
aws s3 cp "./Show-S01E01.mkv" "s3://$R2_BUCKET_NAME/anime/Show/Season-01/Show-S01E01.mkv" \
  --endpoint-url "https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com"
```
(No `aws` CLI: upload in the Cloudflare dashboard → R2 → bucket → Upload, keeping the folder path.)

Then:
```bash
curl -s -X POST https://api.kowaii.bond/api/v1/admin/scan -H "Authorization: Bearer $API_SECRET"
# JSON: scan.queued >= 1 and worker.dispatched true (false => WORKER_GITHUB_* missing; run the workflow by hand)
```
Watch GitHub → Actions → *kowaii-worker* until it is green (10-40 min per episode). Then:
```bash
curl -s "https://api.kowaii.bond/api/v1/admin/jobs?status=completed" -H "Authorization: Bearer $API_SECRET"
curl -s "https://api.kowaii.bond/api/v1/admin/seasons/unlinked" -H "Authorization: Bearer $API_SECRET"
```
The player URL needs the season linked to an AniList id. If the season is listed as unlinked, ask the owner for the AniList id (the number in `anilist.co/anime/<id>`) and:
```bash
curl -s -X POST https://api.kowaii.bond/api/v1/admin/seasons/<seasonId>/link \
  -H "Authorization: Bearer $API_SECRET" -H "content-type: application/json" -d '{"anilistId":<id>}'
```
**Verify in the browser:** the player only renders inside an iframe (opened directly it shows a "We're Sorry" page; that is intentional). Open https://api.kowaii.bond/ (landing page), use its generator with the AniList id and episode 1, language **dub**, and confirm the preview plays, shows the Hindi audio, and the seek bar thumbnails appear. Take one screenshot for the report.

## 10. Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Vercel build fails at `prisma migrate deploy` | `DIRECT_URL` missing or it is the pooled string. Use the direct (non-`-pooler`) string. |
| `/healthz` returns `STARTUP_FAILED` | An environment variable is missing or invalid; open Vercel → Logs, the message names it. Most common: `API_SECRET` shorter than 32 characters, `R2_*` incomplete, `CDN_BASE_URL` set to the `r2.cloudflarestorage.com` endpoint (must be `https://cdn.kowaii.bond`). |
| `/api/...` or `/s-1/...` is a Vercel 404 | The Function was not built. Confirm `vercel.json` and `api/index.ts` are in the repo root and Root Directory is `./`; redeploy with *Clear build cache*. |
| Prisma "query engine not found" | Redeploy with *Clear build cache*; `binaryTargets` already contains `rhel-openssl-3.0.x`. |
| Domain stuck on *Invalid Configuration* | The Cloudflare record is proxied (orange). Switch to DNS only; recheck target value. |
| Player black screen, console shows CORS errors on `cdn.kowaii.bond` | R2 CORS (section 7) missing `https://api.kowaii.bond`. |
| Scan finds the file but it is `needs_review` | Filename does not follow section 9. Rename the object (copy then delete the old key only with owner approval) and rescan. |
| Episode stuck `queued` | Worker has not run. Actions → *kowaii-worker* → Run workflow; check the token/`WORKER_GITHUB_*` if automatic wake fails. |
| Worker run red | Open the log. `failed: 1` with FFmpeg errors means a bad source file; `reprocess` via `POST /api/v1/admin/episodes/<episodeId>/reprocess`. Auth errors mean an Actions secret is wrong. |
| Plays but audio is not Hindi | Audio track not tagged `hin`; retag (section 9) and reprocess the episode. Use `/dub` in embed URLs. |
| Actions minutes running out (private repo) | Make the repo public, or run `npm run worker:once` on the owner's PC with `.env.deploy` loaded. |

## 11. Final report to the owner

Reply with: ✅/❌ per phase; the live URLs (`https://api.kowaii.bond/`, `/healthz`, a working embed URL); the GitHub repo URL; where `.env.deploy` is (never its contents); the embed snippet to paste on `kowaii.bond`:

```html
<iframe src="https://api.kowaii.bond/s-1/<anilistId>/1/dub?autostart=0"
        allow="autoplay; fullscreen; picture-in-picture" allowfullscreen
        style="width:100%;aspect-ratio:16/9;border:0"></iframe>
```
and the daily routine: upload to R2 → `POST /api/v1/admin/scan` → wait for the Actions run → link the AniList id if listed as unlinked. Mention known limits: the Chromecast and Anime4K buttons do not work (files missing from the supplied frontend), and free-tier limits (Vercel Hobby is non-commercial; Neon free is 0.5 GB; private-repo Actions is 2,000 minutes/month).
