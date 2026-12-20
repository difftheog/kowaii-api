> **Legacy reference.** Written for the previous self-hosted setup (Docker/Redis/own VM, `examples/` player). The player, queue and deployment parts are superseded by `README.md` and `DEPLOYMENT.md`; the API and R2 sections are still accurate.

# Kowaii Video Hosting & Playback Platform

A self-hosted video ingestion, transcoding and playback backend for **Kowaii**.

You upload anime files directly to a Cloudflare R2 bucket. Kowaii discovers originals, identifies anime/season/episode from folder and filename conventions, converts MKV/MP4/MOV/AVI/WebM into adaptive HLS with FFmpeg, publishes the result back to R2, and serves a public playback API. Video bytes are always delivered through your R2 custom domain (`https://cdn.kowaii.bond`), never through the R2 S3 endpoint and never through the API server.

```
 R2 originals                        Worker VM                              R2 processed/                      Browser
┌─────────────────┐   list/scan   ┌───────────────────────────────┐      ┌──────────────────────┐       ┌──────────────────┐
│ anime/...       │──────────────▶│ API: discovery scanner        │      │ master.m3u8          │       │ examples/        │
│ uploads/...     │               │        │                      │      │ 360p/480p/720p/...   │       │ embed.html       │
└─────────────────┘               │        ▼ BullMQ + PostgreSQL  │      │ audio/ja-1, en-2/... │       │ HLS.js           │
          │ download original     │ Worker: FFmpeg + FFprobe      │─────▶│ subtitles/*.vtt      │◀──────│ player requests  │
          └──────────────────────▶│ staging upload → publish      │      │ thumbnails/*         │  CDN  │ /stream + files  │
                                  └───────────────────────────────┘      └──────────────────────┘       └────────┬─────────┘
                                              ▲                                    ▲                           │
                                              │ SQL / jobs                         │ https://cdn.kowaii.bond   │ JSON
                                        PostgreSQL + Redis                         │                           ▼
                                                                                   └──────────────── https://api.kowaii.bond
```

## 1. What is implemented

- **Automatic R2 discovery** on `anime/` and `uploads/` prefixes, ignoring `processed/`.
- **Flexible filename parser** for `S01E01`, `S1E1`, `01x01`, `Episode 01`, `EP01` and `E01`; ambiguous files become `needs_review` with a logged reason instead of being guessed.
- **Stable deterministic IDs** for anime, seasons, episodes and source objects, plus ETag + size + last-modified change detection and duplicate prevention.
- **Real MKV → HLS pipeline** using FFmpeg/FFprobe:
  - download original to temporary disk without buffering it in RAM;
  - probe codecs, resolution, frame rate, duration, audio and subtitle streams;
  - generate 360p / 480p / 720p / 1080p renditions only up to the source resolution (never upscaling);
  - H.264 video + AAC audio, 5-second MPEG-TS segments by default, VOD media playlists and a generated master playlist;
  - separate HLS audio renditions so multiple audio languages can be selected;
  - text subtitle conversion to WebVTT (SRT/ASS/SSA/mov_text/WebVTT) and preservation of original text subtitle files;
  - bitmap/unsupported subtitle formats are recorded in the database, surfaced by `/subtitles`, and logged as warnings — never silently discarded;
  - poster, storyboard sprite sheets and `storyboard.vtt`;
  - strict validation of master/media playlists, segment references, WebVTT and storyboard references before upload;
  - resumable job workspace with cached probe/transcode markers and staging upload reuse;
  - upload to `processed/.staging/{jobId}/…`, publish to `processed/anime/{animeId}/{episodeId}/…` with `master.m3u8` last, then prune stale files;
  - temporary files always cleaned up (also after final failure).
- **Hardware encoder detection** (`auto`): tries `h264_nvenc`, `h264_qsv`, `h264_vaapi` with a real tiny test encode and falls back to CPU `libx264`; can be pinned to `none`/`nvenc`/`qsv`/`vaapi`.
- **PostgreSQL metadata/status** through Prisma, including anime, seasons, episodes, source objects and processing job logs.
- **BullMQ + Redis queue** in production with retries/exponential backoff and a configurable FFmpeg concurrency limit; an in-process queue is available for development/tests.
- **Versioned playback API** under `/api/v1`, admin endpoints protected by `API_SECRET`, rate limiting on public endpoints, CORS, structured Pino logs with secret redaction.
- **Production embed player** served at `/embed/{episodeId}` with a clean glass-control UI, adaptive + manual quality, multi-audio selection, subtitles, play/pause, seeking, volume, playback speed, fullscreen, picture-in-picture, resume playback, storyboard hover previews and host-page messaging. `examples/player.html` is a minimal iframe demo host.
- **Deployment assets**: multi-stage Dockerfile with FFmpeg, Docker Compose (PostgreSQL, Redis, migrations, API, worker), Nginx reverse-proxy example, backup script, env template.

## 2. Project structure

```text
kowaii-video-hosting-pipeline/
  src/
    app.ts                     Fastify application, error envelope, local CDN route
    server.ts                  API entrypoint (+ periodic scanner)
    worker.ts                  BullMQ worker entrypoint
    runtime.ts                 Production composition root (Prisma, R2, BullMQ)
    config/                    Zod env validation, Pino logger
    domain/                    Domain types and processing statuses
    repositories/              Repository contract, Prisma and in-memory implementations
    jobs/                      Queue contract, BullMQ/Inline queues, scheduler, processor
    plugins/                   Admin auth hook, Zod validation helpers
    modules/
      admin/                   Admin routes + health service
      anime/                   Search, anime, episode-list routes
      discovery/               Filename parser + R2 scanner
      episodes/                Episode playback routes
      playback/                Playback service (gating, CDN URL generation)
      storage/                 ObjectStorage contract, R2 S3 implementation, local test storage, key safety
      subtitles/               Language normalization and labels
      transcoding/             FFprobe, quality profiles, encoder selection, HLS builder/validators, media pipeline
    utils/                     Errors, stable IDs, child-process runner
  prisma/
    schema.prisma
    migrations/20261218000000_init/migration.sql
  scripts/
    scan-r2.ts                 Manual scan CLI
    process-episode.ts         Synchronous single-episode processing CLI
    make-sample-video.ts       Generates a test MKV with 2 audio + 2 subtitle tracks
    verify-player.ts           Real-browser player verification (local Edge/Chrome)
  examples/embed.html          Production embed player markup
  examples/assets/player.css   Embed player styles (glass controls, responsive)
  examples/assets/player.js    Embed player runtime (HLS.js, settings, resume, host messaging)
  examples/assets/embed-api.js Host-page SDK (createPlayerClient, events, commands)
  examples/player.html         Minimal iframe demo host for local preview
  cloudflare/keepalive-worker.js  Scheduled API keepalive Worker
  cloudflare/wrangler.toml     Worker cron configuration (every 5 minutes)
  docker/nginx/kowaii-api.conf Nginx reverse-proxy example (optional; live deployment uses Tunnel)
  docker/backup.sh             PostgreSQL backup helper
  DEPLOYMENT.md                Beginner deployment runbook and current live setup
  tests/                       Parser, HLS, profiles, storage, R2 mock, API errors, full FFmpeg E2E
  Dockerfile
  docker-compose.yml
  .env.example
```

## 3. Requirements

- **Linux VM (recommended)**: Ubuntu 22.04/24.04 LTS, 2+ vCPU, 2+ GB RAM (4 GB+ and 2+ vCPU for faster 1080p transcodes).
- **Docker path**: Docker Engine + Docker Compose v2 plugin. The image installs FFmpeg (with `ffprobe`), Node 22, OpenSSL and `tini`.
- **Bare-metal path**: Node.js 22+, FFmpeg + FFprobe 5.1+ (6/7/8/9 also work), PostgreSQL 14+, Redis 6+ (Redis 7 recommended).
- **Cloudflare**: a zone containing `kowaii.bond`, an R2 bucket, and an R2 API token scoped to that bucket.

This project was built and tested locally with Node 26.13.1, npm 11.20.0, FFmpeg/FFprobe 9.0.2 on Windows 11. Docker, PostgreSQL, Redis and a real R2 bucket were **not** available on the build machine, so those integrations are implemented and statically/unit validated but must be exercised on your VM (see §13).

## 4. Configuration

Copy `.env.example` to `.env` and fill it in. Never commit `.env`.

```bash
cp .env.example .env
# Generate an admin secret
openssl rand -hex 32
```

Key variables (see `.env.example` for every option and comment):

| Variable | Purpose |
|---|---|
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | R2 S3-compatible credentials and bucket. |
| `R2_ENDPOINT` | Optional; derived as `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com` when blank. |
| `CDN_BASE_URL` | Public playback origin, e.g. `https://cdn.kowaii.bond`. Production validation rejects the R2 S3 endpoint here. |
| `DATABASE_URL` | PostgreSQL connection string. Must match `POSTGRES_*` in `.env` for Compose. |
| `REDIS_URL` | BullMQ backend. Required when `QUEUE_DRIVER=bullmq` (the only production mode). |
| `API_SECRET` | Admin bearer secret. Must be 32+ characters in production. |
| `DISCOVERY_PREFIXES` | Comma-separated original prefixes; default `anime/,uploads/`. `processed/` is forbidden. |
| `SCANNER_ENABLED`, `SCAN_INTERVAL_SECONDS` | Periodic scanner toggle and interval (default 300 s). |
| `FFMPEG_CONCURRENCY` | Max simultaneous FFmpeg jobs in the worker (default 1). |
| `FFMPEG_PRESET`, `VIDEO_CRF`, `VIDEO_MAXRATE`, `VIDEO_BUFSIZE`, `AUDIO_BITRATE`, `HLS_SEGMENT_DURATION` | Encoding controls. |
| `HWACCEL` | `auto` (probe real encoders + fallback), `none`, `nvenc`, `qsv`, `vaapi`. |
| `JOB_ATTEMPTS`, `JOB_BACKOFF_MS` | BullMQ retry policy (defaults 3 attempts, 30 s exponential base). |
| `CORS_ORIGINS` | Comma-separated site origins allowed to call the API, e.g. `https://kowaii.bond,https://www.kowaii.bond`. |

Credentials are never logged (Pino redacts auth headers and secret fields) and admin routes never echo configuration.

## 5. Cloudflare R2 setup

### 5.1 Bucket and API token

1. In Cloudflare Dashboard → **R2 Object Storage**, create a bucket named `kowaii-videos` (or set `R2_BUCKET_NAME` to yours). Do **not** enable the `r2.dev` Public Development URL; use the protected custom domain described below.
2. Go to **R2 → Overview → Manage R2 API Tokens → Create API token**.
3. Permission: **Object Read & Write**, scoped to the `kowaii-videos` bucket.
4. Copy the Access Key ID and Secret Access Key into `.env`.
5. Find the Account ID in the R2 dashboard and set `R2_ACCOUNT_ID`. Leave `R2_ENDPOINT` blank unless you use a custom S3 endpoint.

The application uses only the S3-compatible API (`@aws-sdk/client-s3`) against the R2 endpoint. Public URLs are built exclusively from `CDN_BASE_URL`.

### 5.2 Custom domain `cdn.kowaii.bond`

1. Ensure `kowaii.bond` is an active zone in the same Cloudflare account.
2. R2 bucket → **Settings → Custom Domains → Connect Domain** → enter `cdn.kowaii.bond`.
3. Cloudflare creates the DNS record and certificate automatically. Wait until the domain status is **Active**.
4. Test:

```bash
curl -I "https://cdn.kowaii.bond/processed/anime/<animeId>/<episodeId>/master.m3u8"
```

After the first episode is processed you should see `content-type: application/vnd.apple.mpegurl` and `cache-control: public, max-age=60`.

### 5.3 R2 CORS policy

HLS.js performs cross-origin playlists, segments, WebVTT and thumbs, and uses Range requests. In R2 bucket → **Settings → CORS Policy**, add:

```json
[
  {
    "AllowedOrigins": [
      "https://api.kowaii.bond",
      "https://kowaii.bond",
      "https://www.kowaii.bond",
      "http://localhost:8080"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range", "If-Modified-Since", "If-None-Match"],
    "ExposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges", "ETag", "Cache-Control", "Content-Type"],
    "MaxAgeSeconds": 86400
  }
]
```

Replace the origins with the exact origins that host the embed/player (include scheme and port, no trailing slash). `https://api.kowaii.bond` is required when using the API-hosted `/embed/...` URL because that document's origin makes the HLS and subtitle requests; the site origins are required when embedding `examples/embed.html` from your own site. For local experiments you can temporarily add `"*"`, but restrict it in production because subtitles loaded through `<track crossorigin="anonymous">` require CORS.

### 5.4 Protect originals on the CDN domain (important)

A Cloudflare R2 **Custom Domain maps the whole bucket**, so without an edge rule `https://cdn.kowaii.bond/anime/…` would expose your original MKV files too. Add a Cloudflare WAF custom rule for `cdn.kowaii.bond` that only allows the published prefix:

```text
(http.host eq "cdn.kowaii.bond" and not starts_with(http.request.uri.path, "/processed/anime/"))
→ Block
```

This allows playback files under `/processed/anime/...` while blocking originals (`/anime/...`, `/uploads/...`) and staging (`/processed/.staging/...`). Verify after applying:

```bash
curl -I "https://cdn.kowaii.bond/anime/Attack-on-Titan/Season-01/Attack-on-Titan-S01E01.mkv"   # expect 403
curl -I "https://cdn.kowaii.bond/processed/anime/<id>/<episode>/master.m3u8"                  # expect 200
```

If you prefer stricter isolation, keep originals in a separate, non-public R2 bucket and add a second storage client/bucket for processed output; the current code intentionally uses one bucket and relies on the WAF rule for public-origin protection.

### 5.5 Caching notes

The worker sets `Cache-Control` per object (`CACHE_CONTROL_PLAYLIST` for `.m3u8`/`.vtt`, `CACHE_CONTROL_MEDIA` for segments/images). Because the public layout is intentionally stable (`processed/anime/{animeId}/{episodeId}/…`), re-encoding an existing episode overwrites the same URLs. If you use Cloudflare cache rules for `cdn.kowaii.bond/processed/*`, purge the episode prefix after a manual reprocess or keep media TTLs modest. The API only marks an episode playable after the new master is published and the database status is `completed`.

## 6. Uploading anime to R2

Upload original files directly to R2; there is no upload dashboard. Supported extensions: `.mkv`, `.mp4`, `.mov`, `.avi`, `.webm` (case-insensitive).

Recommended layout:

```text
anime/
  Attack-on-Titan/
    Season-01/
      Attack-on-Titan-S01E01.mkv
      Attack-on-Titan-S01E02.mkv
  Solo-Leveling/
    Season-01/
      Solo-Leveling-S01E01.mkv
uploads/
  Naruto/
    Naruto-Episode-001.mkv
    Naruto-Episode-002.mkv
  Jujutsu-Kaisen/
    Season-02/
      Jujutsu-Kaisen-01x05.mkv
```

Rules the parser applies:

- First folder after the prefix is the anime title (`Attack-on-Titan` → display title `Attack on Titan`, slug `attack-on-titan`).
- Optional second folder must look like `Season-01`, `Season 01`, `Season_1`, `Series 1` or `S01`.
- Files deeper than one season folder, or inside an unrecognized subfolder, are marked `needs_review`.
- Recognized episode markers: `S01E01`, `S1E1`, `01x01`, `Episode 01`, `EP01`, `Ep01`, `E01` (case-insensitive, with optional separators).
- If a filename also contains a season marker, it must match the season folder (`Season-02/Show-S01E01.mkv` is rejected as `SEASON_MISMATCH`).
- If the filename starts with a title, it must match the anime folder after normalization (`Naruto/Other-Show-E01.mkv` → `TITLE_MISMATCH`). A filename with no leading title (e.g. `S01E01.mkv`) is accepted.
- Multiple episode markers (`S01E01-E02`, `S01E01-02x02`), zero markers, episode/season `0`, unsupported extensions or unsafe keys are not guessed: the object is stored as a `SourceAsset` with status `needs_review`, and the reason is written to logs and the database.
- Trailing text after the marker becomes the episode title unless it is a release tag (`1080p`, `x264`, `WEB-DL`, etc.).

Stable IDs are deterministic hashes: `an_<16 hex>`, `se_<16 hex>`, `ep_<16 hex>`, `src_<16 hex>`. Re-uploading or rescanning the same name never creates a new ID.

Example using the AWS CLI (or rclone) against R2:

```bash
aws s3 cp ./Attack-on-Titan-S01E01.mkv \
  s3://kowaii-videos/anime/Attack-on-Titan/Season-01/Attack-on-Titan-S01E01.mkv \
  --endpoint-url "https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
```

The scanner picks it up on the next interval (`SCAN_INTERVAL_SECONDS`, default 300 s), or immediately via `POST /api/v1/admin/scan`.

Generate a small local sample MKV (720p, two audio tracks, SRT + ASS subtitles):

```bash
npm run sample:video
# -> examples/sample/Test-Anime-S01E01.mkv
```

## 7. How discovery works

`DiscoveryScanner` runs inside the API process when `SCANNER_ENABLED=true`:

1. Lists all objects under each `DISCOVERY_PREFIXES` entry.
2. Ignores non-video extensions and anything under `processed/` (and rejects unsafe keys).
3. Computes a fingerprint `etag|size|lastModified`.
4. For a new supported object:
   - parses the key;
   - creates/updates a `SourceAsset`;
   - if valid, creates/reuses Anime → Season → Episode and schedules a `ProcessingJob`;
   - if ambiguous, stores `needs_review` and logs the reason.
5. For an existing object:
   - unchanged fingerprint → only refreshes `lastSeenScanId`; recovers an interrupted in-flight job if its queue entry is missing;
   - changed fingerprint → updates metadata and schedules reprocessing (unless a job is currently in flight, in which case the change is deferred to the next scan for safety);
   - duplicate mapping to an episode already supplied by another object → new source becomes `needs_review` with a duplicate reason.
6. After a complete listing, sources not seen in this scan are marked `missingAt`. Their processed HLS output is kept intact; missing originals are never auto-deleted.
7. The scan summary records listed/discovered/changed/unchanged/queued/needsReview/recovered/deferred/missing/errors counts.

A scan cannot overlap with itself (`409 SCAN_IN_PROGRESS`). The scanner does not delete R2 data.

Statuses flow through:

```text
discovered → queued → downloading → probing → transcoding → uploading → completed
                                                                       ↘ failed
needs_review (ambiguous/duplicate originals, or a changed source that no longer parses)
```

Only `completed` episodes with a published master playlist key are visible through public playback endpoints.

## 8. How MKV → HLS conversion works

The worker (`src/worker.ts`) consumes BullMQ jobs and calls `EpisodeProcessor` → `MediaPipeline`.

### 8.1 Pipeline stages

1. **Download** the original from R2 to `WORK_DIR/jobs/{jobId}/source.<ext>` using a streamed `GetObject` (never the whole file in RAM). Writes a marker with the source fingerprint so retries can reuse it.
2. **Probe** with FFprobe JSON: video codec/profile/resolution/frame rate/bitrate, all audio streams, all subtitle streams, duration. Result cached in `probe.json` for retries.
3. **Video renditions**: profiles are selected from source height:
   - source 1080p+ → 360p, 480p, 720p, 1080p
   - source 720p → 360p, 480p, 720p
   - source 480p → 360p, 480p
   - source 360p → 360p
   - sub-360p → one native (even-rounded) rendition
   - never upscales; preserves aspect ratio (`scale=-2:{height}`); width/height/codec strings are re-probed from the generated segment.
4. **Audio renditions**: every audio stream becomes its own AAC-LC stereo 48 kHz HLS media playlist under `audio/{lang}-{ordinal}/`. Language/title metadata is normalized; labels are unique. The default audio prefers `DEFAULT_AUDIO_LANGUAGE` (default `ja`) and falls back to the first stream.
5. **Subtitles**:
   - text codecs `subrip`/`srt`, `ass`, `ssa`, `mov_text`, `webvtt`, `text` are converted with FFmpeg to plain WebVTT;
   - the original SRT/ASS/SSA/WebVTT stream is also copied to `subtitles/original/` when possible;
   - bitmap codecs (`hdmv_pgs_subtitle`, `dvd_subtitle`, `dvb_subtitle`, `xsub`, `dvb_teletext`) and failed conversions are recorded in `unsupportedSubtitles`, logged, and returned by `GET /episodes/:id/subtitles`;
   - ASS styling is **not** rendered in the browser; converted ASS is plain WebVTT (styling is stripped by FFmpeg);
   - default subtitle prefers `DEFAULT_SUBTITLE_LANGUAGE` (default `en`), else the first converted track.
6. **Thumbnails**: `thumbnails/poster.jpg`, tiled `thumbnails/sprite_###.jpg`, and `thumbnails/storyboard.vtt` with `#xywh=` references.
7. **Master playlist** built independently of FFmpeg with one `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio"` entry per audio track and one `#EXT-X-STREAM-INF` per video rendition. Bandwidth is estimated from generated segment sizes.
8. **Validation** before any upload:
   - master is `#EXTM3U`, has at least one variant, all URIs relative/safe, every referenced playlist exists and validates;
   - media playlists are VOD (`#EXT-X-ENDLIST`), have valid target durations/EXTINF, relative basename segment references, and every segment exists and is non-empty (audio sync bytes are verified in tests);
   - WebVTT has a valid header/cues; storyboard references existing sprites with valid `xywh` rectangles;
   - every referenced output is present in the upload manifest.
9. **Upload** to `processed/.staging/{jobId}/{relativePath}` with correct `Content-Type` and `Cache-Control`. Existing same-size staging objects are reused on retry. Files above 64 MB use R2 multipart upload (S3 `CreateMultipartUpload` / `UploadPart` / `CompleteMultipartUpload`, abort on error); HLS segments are normally small single PUTs.
10. **Publish** by server-side copying all non-master files to `processed/anime/{animeId}/{episodeId}/…`, copying `master.m3u8` last, verifying the final master size, and deleting final-prefix objects that are not in the new manifest (this is how stale 480p/720p outputs disappear when a replaced source is smaller).
11. **Database completion** updates episode metadata and status to `completed`; staging and the job workspace are then deleted.

### 8.2 Output layout

```text
processed/anime/{animeId}/{episodeId}/
  master.m3u8
  360p/
    index.m3u8
    segment_00000.ts
  480p/...
  720p/...
  1080p/...
  audio/
    ja-1/{index.m3u8, segment_00000.ts, ...}
    en-2/{index.m3u8, segment_00000.ts, ...}
  subtitles/
    en-1.vtt
    ja-2.vtt
    original/{en-1.srt, ja-2.ass, ...}
  thumbnails/
    poster.jpg
    sprite_000.jpg
    storyboard.vtt
```

Content types set on upload:

| Extension | Content-Type |
|---|---|
| `.m3u8` | `application/vnd.apple.mpegurl` |
| `.ts` | `video/mp2t` |
| `.m4s` | `video/iso.segment` (supported by content-type map; current muxer uses MPEG-TS) |
| `.vtt` | `text/vtt` |
| `.jpg` / `.jpeg` | `image/jpeg` |
| `.srt` | `application/x-subrip` |
| `.ass` / `.ssa` | `text/x-ssa` |

### 8.3 Encoding settings

- CPU: `libx264`, `FFMPEG_PRESET` (default `medium`), `VIDEO_CRF` (default 21), optional `VIDEO_MAXRATE`/`VIDEO_BUFSIZE`; audio `aac_low`, `AUDIO_BITRATE` (default 128k), stereo 48 kHz.
- Segments: `HLS_SEGMENT_DURATION` (default 5, production enforces ≥4), forced keyframes at segment boundaries, closed GOP (`-g`, `-keyint_min`, `-sc_threshold 0`).
- Hardware (`HWACCEL`): `auto` tests `h264_nvenc`, `h264_qsv`, `h264_vaapi` with a real 1-second encode and uses the first that succeeds; otherwise CPU. `none` disables probing; naming a device forces it and falls back with a warning if unavailable. VAAPI uses `/dev/dri/renderD128` (pass the device into the container if you use it).
- `FFMPEG_CONCURRENCY` limits simultaneous jobs per worker process. Keep it at 1 on a 2 GB VM.
- `FFMPEG_TIMEOUT_SECONDS` (default 4 hours) kills stuck FFmpeg/FFprobe processes.

### 8.4 Retries, resumability and failure handling

- BullMQ retries failed jobs (`JOB_ATTEMPTS`, exponential backoff `JOB_BACKOFF_MS`).
- Retries reuse the same `jobId`, work directory, download marker, probe cache, per-rendition `.done.json` markers and staged uploads; completed transcodes are not repeated after a late upload failure.
- A profile directory with a missing/invalid playlist is rebuilt from scratch. Staging is never published unless local validation passes.
- On final failure, workspace and staging are removed, episode status becomes `failed`, and `processingError` plus job logs are stored (`GET /api/v1/admin/jobs`).
- R2 calls retry transient network/5xx/429 failures with exponential backoff; non-retryable errors (access denied, missing object) fail immediately.
- Interrupted queue entries are recovered by the scanner on the next scan (DB `queued`/in-flight episode with no live queue entry gets a new job; `inline` process restarts are also covered).

## 9. Playback API

Base URL: `https://api.kowaii.bond/api/v1` (production). All responses are JSON; errors are:

```json
{ "success": false, "error": { "code": "EPISODE_PROCESSING", "message": "Episode is still being processed", "details": { "status": "transcoding" } } }
```

### 9.1 Public endpoints (rate limited)

Rate limit: `PUBLIC_RATE_LIMIT_MAX` requests per `PUBLIC_RATE_LIMIT_WINDOW` per client IP (default 120/minute). Exceeding it returns `429 RATE_LIMITED`.

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/search?q=&limit=&offset=` | Search anime by title/slug. `limit` 1–50, `offset` ≥0. |
| GET | `/api/v1/anime/:animeId` | Anime details with only completed/playable episodes grouped by season. |
| GET | `/api/v1/anime/:animeId/episodes?season=` | Completed/playable episodes; optional season filter. |
| GET | `/api/v1/episodes/:episodeId` | Playable episode detail (qualities, audio, subtitles, URLs). |
| GET | `/api/v1/episodes/:episodeId/servers` | Available playback servers. Currently `Kowaii` (HLS). |
| GET | `/api/v1/episodes/:episodeId/stream` | Playback stream response for the player. |
| GET | `/api/v1/episodes/:episodeId/subtitles` | Converted WebVTT tracks plus `unsupported` subtitle metadata. |

The production embed surface lives outside the versioned JSON API:

| Method | Path | Description |
|---|---|---|
| GET | `/embed` and `/embed/:episodeId` | The iframe-ready HLS.js player. Episode ID is read from the path or `?episodeId=`. |
| GET | `/embed/assets/player.css`, `/embed/assets/player.js` | Allowlisted embed assets with cache/CSP headers. |

IDs must match `an_[a-f0-9]{16}` / `ep_[a-f0-9]{16}`; malformed IDs return `400 VALIDATION_ERROR` on JSON routes. The embed page handles an invalid episode with its own clean error state.

#### Stream response example

```json
{
  "success": true,
  "server": "Kowaii",
  "type": "hls",
  "episodeId": "ep_0123456789abcdef",
  "episode": {
    "id": "ep_0123456789abcdef",
    "animeId": "an_0123456789abcdef",
    "animeTitle": "Attack on Titan",
    "seasonNumber": 1,
    "episodeNumber": 1,
    "title": null,
    "durationSeconds": 1440.2
  },
  "sources": [
    {
      "quality": "auto",
      "url": "https://cdn.kowaii.bond/processed/anime/an_0123456789abcdef/ep_0123456789abcdef/master.m3u8",
      "type": "application/vnd.apple.mpegurl"
    }
  ],
  "qualities": [
    {
      "quality": "720p",
      "width": 1280,
      "height": 720,
      "bandwidth": 2600000,
      "codecs": "avc1.64001f,mp4a.40.2",
      "url": "https://cdn.kowaii.bond/processed/anime/an_0123456789abcdef/ep_0123456789abcdef/720p/index.m3u8"
    }
  ],
  "tracks": [
    {
      "label": "English",
      "language": "en",
      "url": "https://cdn.kowaii.bond/processed/anime/an_0123456789abcdef/ep_0123456789abcdef/subtitles/en-1.vtt",
      "kind": "captions",
      "default": true
    }
  ],
  "audio": [
    { "label": "Japanese", "language": "ja", "default": true, "groupId": "ja-1" },
    { "label": "English", "language": "en", "default": false, "groupId": "en-2" }
  ],
  "poster": "https://cdn.kowaii.bond/processed/anime/an_0123456789abcdef/ep_0123456789abcdef/thumbnails/poster.jpg",
  "storyboard": "https://cdn.kowaii.bond/processed/anime/an_0123456789abcdef/ep_0123456789abcdef/thumbnails/storyboard.vtt"
}
```

- `sources[0]` is always the adaptive master playlist; HLS.js reads variants and audio renditions from it.
- `tracks` is a sidecar WebVTT list (not embedded in the master), so the player adds `<track>` elements.
- `audio[].groupId` matches the audio directory name (`audio/{groupId}/index.m3u8`). HLS.js exposes actual audio tracks from the master's `#EXT-X-MEDIA` entries.
- Only `completed` episodes with a non-null `hlsMasterKey` can produce a stream. Other states return:

| Status | HTTP | Error code |
|---|---|---|
| Not found | 404 | `EPISODE_NOT_FOUND` / `ANIME_NOT_FOUND` |
| `discovered`/`queued`/`downloading`/`probing`/`transcoding`/`uploading` | 409 | `EPISODE_PROCESSING` (with `details.status`) |
| `failed` | 409 | `EPISODE_UNAVAILABLE` |
| `needs_review` | 409 | `EPISODE_UNAVAILABLE` |
| Completed but missing master key | 409 | `STREAM_UNAVAILABLE` |

No R2 keys, bucket names, credentials or internal job errors are included in public responses.

#### Search/detail/list shapes

- `GET /search` → `{ success, items: [{ id, title, slug, seasonCount, episodeCount, availableEpisodeCount }], pagination: { total, limit, offset, hasMore } }`
- `GET /anime/:id` → `{ success, anime: { id, title, slug, seasons: [{ seasonNumber, episodes: [PublicEpisodeSummary] }] } }`
- `GET /anime/:id/episodes` → `{ success, animeId, season, episodes: [PublicEpisodeSummary], count }`
- `PublicEpisodeSummary` = `{ id, animeId, seasonNumber, episodeNumber, title, durationSeconds, poster, streamUrl, serversUrl }`

### 9.2 Admin endpoints (`API_SECRET` required)

Authenticate with either header:

```http
Authorization: Bearer <API_SECRET>
```

or

```http
X-API-Key: <API_SECRET>
```

Missing/invalid credentials return `401 UNAUTHORIZED`. Comparison is constant-time over SHA-256 digests.

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/admin/scan` | Run a manual R2 rescan; returns the scan summary. `409 SCAN_IN_PROGRESS` if one is running. |
| POST | `/api/v1/admin/episodes/:id/reprocess` | Queue a fresh processing job (202). `409 ALREADY_PROCESSING` if a live job exists; `404` if unknown. |
| GET | `/api/v1/admin/jobs?status=&episodeId=&limit=&offset=` | Recent processing jobs with status, attempts, error, timestamps and logs (max 100 per page). |
| GET | `/api/v1/admin/health` | Dependency checks (DB, storage, queue, FFmpeg, FFprobe), episode/source status counts, scanner state, last scan summary. Returns 503 with `success:false` if any dependency is unhealthy. |

`GET /healthz` (outside `/api/v1`) is a minimal unauthenticated liveness probe used by Docker; it does not touch dependencies and is exempt from rate limiting.

## 10. Connecting the API to `kowaii.bond` and the player

### 10.1 DNS and TLS

- Point `api.kowaii.bond` at the VM's public IP (Cloudflare DNS A/AAAA record works; proxied or DNS-only both work). If proxied, use SSL mode **Full (strict)**, ensure Cloudflare does not cache `/api/*` JSON, and configure Nginx `real_ip_header CF-Connecting-IP` with Cloudflare's IP ranges so per-client rate limiting sees the real visitor IP. DNS-only avoids that extra setup.
- Point `cdn.kowaii.bond` via the R2 **Custom Domain** flow (not an A record to the VM).
- Open inbound ports 80 and 443 on the VM firewall/security group; keep 3000, 5432 and 6379 bound to localhost.

### 10.2 Nginx + Let's Encrypt

```bash
sudo apt-get update
sudo apt-get install -y nginx certbot
# 1. Obtain the certificate first (DNS for api.kowaii.bond must already point to this VM).
#    certbot --standalone briefly needs port 80, so stop Nginx if it is already running.
sudo systemctl stop nginx
sudo certbot certonly --standalone -d api.kowaii.bond
# 2. Now the certificate paths referenced by the config exist; enable the TLS proxy config.
sudo cp docker/nginx/kowaii-api.conf /etc/nginx/sites-available/kowaii-api.conf
sudo ln -sf /etc/nginx/sites-available/kowaii-api.conf /etc/nginx/sites-enabled/kowaii-api.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
# 3. Verify auto-renewal (the certbot package installs a systemd timer).
sudo certbot renew --dry-run
```

The example config proxies only to `127.0.0.1:3000`; it never serves video files. Ensure `TRUST_PROXY=true` in `.env` so the API rate limiter sees real client IPs, and keep port 3000 bound to `127.0.0.1` (Compose already does this). If you already have Nginx serving other sites, adapt the config and use `certbot --nginx`/webroot instead so port 80 is not stopped.

### 10.3 Frontend integration

The website should call the API; it must never construct R2 URLs itself.

```js
const API = 'https://api.kowaii.bond';

const servers = await fetch(`${API}/api/v1/episodes/${episodeId}/servers`).then((r) => r.json());
// -> servers.servers: [{ id: 'kowaii', name: 'Kowaii', type: 'hls', available: true, default: true }]

const stream = await fetch(`${API}/api/v1/episodes/${episodeId}/stream`).then((r) => r.json());
// -> stream.sources[0].url = https://cdn.kowaii.bond/processed/.../master.m3u8
// -> stream.tracks = sidecar WebVTT subtitles; stream.audio describes audio languages
```

- Set `CORS_ORIGINS` to the exact origin(s) serving your site/player (e.g. `https://kowaii.bond,https://www.kowaii.bond`).
- Add those same origins to the R2 CORS policy so HLS.js can fetch playlists, segments and subtitles from `cdn.kowaii.bond`.

### 10.4 Production embed player

The production embed is served by the API at:

```text
https://api.kowaii.bond/embed/ep_0123456789abcdef
```

Optional query parameters:

| Parameter | Meaning |
|---|---|
| `autoplay=1` | Try to start playback immediately. Browsers usually require `muted=1` for this. |
| `muted=1` | Start muted (useful with autoplay and for silent previews). |
| `start=85` | Start at 85 seconds instead of using the saved resume position. |
| `api=https://api.kowaii.bond` | Override the API origin when hosting `embed.html` yourself. |

Example integration:

```html
<div style="width:100%;max-width:1100px;margin:0 auto;aspect-ratio:16/9">
  <iframe
    src="https://api.kowaii.bond/embed/ep_0123456789abcdef"
    title="Kowaii episode player"
    style="display:block;width:100%;height:100%;border:0;border-radius:18px;background:#000"
    allow="autoplay; fullscreen; picture-in-picture"
    allowfullscreen
    loading="lazy"
  ></iframe>
</div>
```

The API sets `Content-Security-Policy: frame-ancestors …` from `CORS_ORIGINS`, so add the site that will embed the iframe to `CORS_ORIGINS`; the matching R2 CORS policy must include `https://api.kowaii.bond` (and any origin hosting `embed.html` directly). Nginx must not send `X-Frame-Options` for `/embed/...`; the supplied config intentionally omits it.

### VidCloud-shaped compatibility URLs

For existing integrations that use the `/s-1` or `/s-2` embed path shape, Kowaii provides a compatibility layer:

```text
https://api.kowaii.bond/s-1/an_0123456789abcdef/1/sub?autostart=1&ts=90
https://api.kowaii.bond/s-2/an_0123456789abcdef/1/dub
```

The `:anime` segment accepts a **Kowaii anime ID or slug**. Numeric AniList/MyAnimeList IDs require an external mapping table and are not guessed. The route resolves only completed/playable episodes and redirects to `/embed/{episodeId}` while preserving `language=sub|dub`, `autostart`, and `ts`. `season=2` can be supplied when an anime has multiple seasons.

An independent host SDK is available at `https://api.kowaii.bond/embed-api.js`:

```js
import { createPlayerClient } from 'https://api.kowaii.bond/embed-api.js';

const frame = document.querySelector('#anime-player');
const client = createPlayerClient(frame);

client.on('ready', () => console.log('Player ready'));
client.on('timeupdate', ({ currentTime, duration, paused, buffered }) => {
  console.log(currentTime, duration, paused, buffered);
});
client.on('ended', () => console.log('Episode ended'));

await client.command('seek', { time: 90 });
const state = await client.command('getState');
```

Supported events include `ready`, `loadedmetadata`, `play`, `pause`, `playing`, `timeupdate`, `ended`, and `error`. Commands include `play`, `pause`, `toggle`, `seek`, `seekBy`, `getState`, `getOptions`, `getPlaybackDetails`, `setVolume`, `setMuted`, `setRate`, `setQuality`, `setAudio`, `setSubtitle`, and `reload`. The SDK speaks only to the Kowaii player bridge; it does not depend on VidCloud servers or its private protocol.

You can also host the static files yourself from `examples/`:

```text
https://kowaii.bond/examples/embed.html?api=https://api.kowaii.bond&episodeId=ep_...
```

`examples/player.html` is a small, matching demo host that iframes the embed and lets you paste an episode ID. It is only for previewing/integration, not a second player implementation.

The embed flow is: episode ID → `GET /servers` → **Kowaii** HLS server → `GET /stream` → HLS.js loads `stream.sources[0].url`. Features:

- full-bleed video surface with rounded corners, compact glass controls, subtle bottom scrim, top-center status pill, and auto-hiding chrome while playing;
- adaptive ABR by default and a settings panel for manual quality (`hls.currentLevel`);
- audio track selection from HLS.js (`hls.audioTracks` / `hls.audioTrack`), with native HLS fallback where supported;
- subtitle selection from the API's sidecar WebVTT tracks, a CC quick toggle, and a top-center “Using compatible subtitles” status;
- play/pause, click-to-seek timeline with buffered range, volume pill, speed chips, fullscreen, picture-in-picture, keyboard shortcuts;
- **resume playback** in `localStorage` under `kowaii:resume:{episodeId}` (saved every 2 s and on pause; skipped near the end; the floating “Start over” action resets it);
- lazy storyboard hover previews on the timeline using `stream.storyboard`;
- clean loading/error states for processing, unavailable, missing and interrupted episodes;
- host-page messaging via `postMessage`.

Host messaging (all messages are same-window-iframe only; validate `event.source`/origin in your site):

- Player → parent: `{ source: 'kowaii:player', version: 1, type, episodeId, ... }` with `loading`, `ready`, `play`, `pause`, `time`, `seeking`, `seeked`, `ended`, `error`, `qualitychange`, `audiochange`, `subtitlechange`, `speedchange`, `volumechange`.
- Parent → player: `{ source: 'kowaii:host', version: 1, command, ... }` with `play`, `pause`, `toggle`, `seek` (`time`), `setVolume` (`volume`, `muted`), `setMuted` (`muted`), `setQuality` (`value`), `setAudio` (`value`), `setSubtitle` (`value`), `setSpeed` (`value`), `reload`.
- In-page API: `window.KowaiiPlayer` exposes `loadEpisode`, `getState`, `play`, `pause`, `seek`, `setQuality`, `setAudio`, `setSubtitle`, `setSpeed`, `setVolume`, `openSettings`, `closeSettings`, `getVideo`.

Native HLS (Safari/iOS without MSE) has platform limitations: manual quality switching is disabled and audio track switching depends on `video.audioTracks` support; HLS.js mode provides the full feature set.

Verify the embed in a real local Edge/Chrome browser (uses in-memory DB + local R2 stand-in + real FFmpeg, requires internet for the HLS.js CDN):

```bash
npm run test:player
```

The verification script drives `/embed/...` directly and saves screenshots to the operating-system temp directory (`kowaii-embed-desktop.png` and `kowaii-embed-mobile.png`).

## 11. Deployment (Linux VM)

> **Live deployment:** the current production instance runs on the Prized `raspberry` box with a Cloudflare Tunnel (`api.kowaii.bond`), Docker Compose, R2, and the `kowaii-keepalive` Worker cron. See `DEPLOYMENT.md`. Nginx/Certbot below is an alternative if the host owns ports 80/443.
>
> Keepalive worker deploy: `cd cloudflare && npx wrangler@latest deploy` (cron `*/5 * * * *`, calls `/healthz`). It prevents the Prized box's 30-minute idle pause while the account's free credit lasts.

### 11.1 Docker Compose (recommended)

Install Docker Engine and the Compose plugin on Ubuntu, for example:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"   # log out/in afterwards
```

Deploy:

```bash
git clone <your-repo> /opt/kowaii-video && cd /opt/kowaii-video
cp .env.example .env
# edit .env: R2 credentials, strong POSTGRES_PASSWORD (also in DATABASE_URL), API_SECRET, CORS_ORIGINS
chmod 600 .env
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f api worker
```

Compose services:

| Service | Role |
|---|---|
| `postgres` | PostgreSQL 16, persistent `postgres_data` volume, bound to `127.0.0.1:5432`. |
| `redis` | Redis 7 with AOF, persistent `redis_data` volume, internal network only. |
| `migrate` | One-shot `npx prisma migrate deploy`; API/worker wait for it to complete successfully. |
| `api` | Fastify API + periodic scanner (`SCANNER_ENABLED=true`), bound to `127.0.0.1:3000`, `/healthz` healthcheck. |
| `worker` | BullMQ worker running FFmpeg/FFprobe, `kowaii_work` volume for resumable job workspaces. |

FFmpeg is installed inside the image at build time (`apt-get install ffmpeg`); no host FFmpeg is required for the Docker path. VAAPI/NVENC hardware acceleration requires passing the device/driver into the `worker` service (e.g. `/dev/dri` group or NVIDIA Container Toolkit); otherwise keep `HWACCEL=auto` and it will fall back to CPU.

API through Nginx: follow §10.2, then `curl https://api.kowaii.bond/healthz`.

Common production commands:

```bash
# Apply pending migrations after an update
docker compose run --rm migrate

# Rebuild and roll the API/worker after pulling new code
docker compose up -d --build api worker

# Run a scan now (admin secret)
curl -X POST https://api.kowaii.bond/api/v1/admin/scan \
  -H "Authorization: Bearer $API_SECRET"

# Inspect jobs/health
curl -H "Authorization: Bearer $API_SECRET" https://api.kowaii.bond/api/v1/admin/jobs
curl -H "Authorization: Bearer $API_SECRET" https://api.kowaii.bond/api/v1/admin/health

# Tail logs
docker compose logs -f api worker

# Reprocess one episode
curl -X POST https://api.kowaii.bond/api/v1/admin/episodes/ep_0123456789abcdef/reprocess \
  -H "Authorization: Bearer $API_SECRET"
```

Scaling: keep one API scanner instance unless you add a distributed scan lock; duplicate scheduling is guarded by DB job rows and deterministic IDs. To increase transcode throughput, raise `FFMPEG_CONCURRENCY` (CPU/RAM permitting) or run additional `worker` containers. The API rate limiter is in-memory per API instance; for multiple API replicas add edge rate limiting at Nginx/Cloudflare.

### 11.2 Bare-metal alternative

```bash
# Requirements: Node 22+, FFmpeg + FFprobe, PostgreSQL, Redis
npm ci
npx prisma migrate deploy
npm run build
export $(grep -v '^#' .env | xargs)   # or use systemd EnvironmentFile=...
node dist/server.js                  # API + scanner
node dist/worker.js                  # separate process/service
```

Run both processes under systemd/supervisor; keep only the API bound to localhost behind Nginx. `npm run scan` and `npm run process -- <episodeId>` are available for operational one-offs (they use `tsx` from devDependencies).

## 12. Backup and recovery

### 12.1 PostgreSQL

Backup (custom compressed format, keeps 14 days):

```bash
bash docker/backup.sh
# -> backups/kowaii-YYYYMMDDTHHMMSSZ.dump
```

Schedule it with cron, e.g. `17 3 * * * cd /opt/kowaii-video && bash docker/backup.sh >> backups/backup.log 2>&1` (make `backups/` first if cron runs before the first manual backup: `mkdir -p backups`).

Restore:

```bash
docker compose stop api worker
docker compose exec -T postgres sh -c 'pg_restore --clean --if-exists -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backups/kowaii-YYYYMMDDTHHMMSSZ.dump
docker compose run --rm migrate
docker compose start api worker
```

Verify with `GET /api/v1/admin/health` and the existing episode/search endpoints.

### 12.2 Redis / queue

PostgreSQL is the source of truth for episodes, source objects and job history. Redis holds BullMQ scheduling state only. If Redis is lost or flushed:

- pending queue entries disappear, but the scanner's recovery pass sees in-flight DB episodes whose queue entry is missing, marks the old job superseded, creates a new job and enqueues it;
- completed episodes are unaffected;
- durable jobs whose workspace markers exist resume; otherwise they restart cleanly.

### 12.3 R2 objects and host files

- Keep bucket versioning/lifecycle protection for originals (`anime/`, `uploads/`); the platform never modifies originals.
- Processed output can always be regenerated from originals via the scanner/`reprocess` endpoint.
- `kowaii_work` only contains transient per-job workspaces; losing it at worst loses resume progress for active jobs.
- After restoring an older database backup, run a manual scan; missing objects are flagged, changed fingerprints are reprocessed, and completed rows still point at deterministic output prefixes.

### 12.4 Common recovery scenarios

- **Worker killed mid-transcode**: BullMQ stalled-job recovery re-runs the job; the worker reuses download/probe/rendition/staged-upload markers. If exhausted, call `POST /admin/episodes/:id/reprocess`.
- **R2 outage during upload**: BullMQ retries; staged files let it continue without re-transcoding.
- **Filename not recognized**: inspect the warning in API logs and the `SourceAsset.reviewReason` in PostgreSQL; rename the R2 object correctly and the next scan creates a new source object (the old `needs_review` source remains until you remove it from the bucket/database).
- **Changed source while processing**: the scanner defers the change fingerprint and picks it up on the following scan after the active job settles.
- **Cloudflare cached old output after reprocess**: purge the episode prefix on `cdn.kowaii.bond` or lower media cache TTLs.

## 13. Testing

```bash
npm test                 # Vitest: parser, profiles, HLS validators, storage, R2 mock, API errors, full FFmpeg E2E
npm run typecheck        # tsc over src, scripts and tests
npm run build            # compiled production output in dist/
npm run test:player      # real Edge/Chrome HLS.js player verification (optional, needs browser + internet)
```

What the suite covers:

- `tests/config.test.ts` — production safety checks: admin secret strength, no inline queue in production, Redis/R2 requirements, CDN-vs-R2 endpoint rejection, processed-prefix ban, HTTPS endpoint, segment duration.
- `tests/filename-parser.test.ts` — all supported markers/layouts and every ambiguity/review case.
- `tests/profiles.test.ts` — no-upscale quality selection for 1080p, 720p, 480p, 360p, 240p, 4K and cinematic sources.
- `tests/hls.test.ts` — master generation/escaping, codec strings, bitrate/timestamps, traversal/missing-segment/VOD validation, WebVTT/storyboard validation.
- `tests/storage.test.ts` — key safety, `safeJoin`, local storage parity, retry policy.
- `tests/r2-storage.test.ts` — R2 S3 command behavior against a mocked S3 client: pagination, streamed download, content types, retry, multipart, copy encoding, 404 handling. No real R2 credentials are used or pretended.
- `tests/api-errors.test.ts` — 404/409/400 envelopes, non-advertising of incomplete rows, admin auth on every admin route, rate-limit 429.
- `tests/e2e.test.ts` — generates a real 720p MKV with 2 audio tracks + SRT/ASS subtitles, uploads it to local storage, runs the real scanner and real FFmpeg pipeline, then asserts:
  - 360p/480p/720p outputs, no 1080p upscale, 2 audio renditions, 2 WebVTT tracks + preserved originals, poster/storyboard/sprites;
  - master playlist references, byte-range MPEG-TS fetches (sync byte `0x47`), CORS/content types, subtitle/poster/storyboard HTTP fetches;
  - all public endpoints, admin auth/health/scan/jobs/reprocess, duplicate mapping `needs_review`;
  - changed-source detection, reprocessing, stale 480p/720p pruning, idempotent rescans.
- `tests/embed-route.test.ts` — verifies `/embed`, `/embed/:episodeId` and allowlisted CSS/JS assets, correct content types, embed CSP and no `X-Frame-Options`.
- `scripts/verify-player.ts` — launches local Edge/Chrome, drives the API-hosted `/embed/:episodeId` against a real HLS stream: checks glass UI state, server/stream loading, play, quality/audio/subtitle/speed controls, volume, CC toggle, storyboard hover preview, fullscreen, resume + Start over, mobile control layout, and captures desktop/mobile screenshots.

Build-machine caveats (honest status):

- **Verified here**: everything in `npm test`, `npm run typecheck`, `npm run build`, `npm run sample:video`, `npm run test:player`, and Prisma client generation / migration SQL generation.
- **Not executed here**: a real Cloudflare R2 bucket, PostgreSQL, Redis/BullMQ worker, Docker image build, or Nginx VM deployment (no Docker/PostgreSQL/Redis on this machine). Those paths are implemented and type-checked, but run `docker compose up --build` and an end-to-end upload on your VM before going live.

## 14. Local development and helper scripts

- `npm install`
- `cp .env.example .env` and for non-production local runs use `NODE_ENV=development`, `STORAGE_DRIVER=local`, `LOCAL_STORAGE_DIR=./.local-r2`, `QUEUE_DRIVER=inline`, `REDIS_URL=` and a local PostgreSQL `DATABASE_URL`. `QUEUE_DRIVER=inline` is rejected in production.
- `npx prisma migrate deploy`
- `npm run dev` (API + scanner) and `npm run dev:worker` (BullMQ worker; requires Redis).
- With `QUEUE_DRIVER=inline`, `npm run scan` performs the scan and waits for queued jobs to finish in-process.
- `npm run process -- ep_0123456789abcdef` runs one episode synchronously outside BullMQ (stop worker / ensure no active job first).
- `npm run sample:video` creates a 720p MKV with two audio tracks and SRT+ASS subtitles.
- Tests never require real R2, PostgreSQL or Redis.

## 15. VidCloud ZIP: architectural reference notes

The supplied archive (`vidcloud (2).zip`) was reviewed only as architectural reference. No VidCloud branding, proprietary code, private protocol, or backend dependency was copied. Findings from the extracted JS/CSS:

- **Player lifecycle / startup**: `mount-*.js` gates the app to iframes (`window.self === window.top` renders a "File not found" page), then renders a startup loader with stages for episode metadata, sources, player, buffer and ready. A separate `player-*.js` wrapper imports the dynamic mount module.
- **Episode/embed URL structure**: `embed-route-*.js` encodes `(server,id,episode,language)` in a compact base64url token (`/s?k=…`) and also supports readable paths like `/s-1/101921/12/sub`; optional `autostart=1` and `ts` (0–604800 s resume offset). The token is simply encoded, not a security boundary; this project intentionally does not copy that scheme or its server IDs. Kowaii uses independent REST routes (`/api/v1/episodes/:id/...`) and its own IDs.
- **Host ↔ player communication**: `client-*.js` wraps an iframe in a postMessage RPC client (`source: "vidcloud:host"`/`"vidcloud:player"`, version, command id, connect handshake, `api.available` event, request/response correlation, 20 s timeout, 64 pending-command limit, origin checks). `protocol-*.js` lists commands such as `getState`, `getOptions`, `getPlaybackDetails`, `play`, `pause`, `togglePlay`, `seek`, `seekBy`, `setVolume`, `setMuted`, `setRate`, `setLoop`, `setSetting`, `setCaptionStyle`, `resetSubtitles`, `loadSubtitles`, `setSleepTimer`, `setTheater`, `setFullscreen`, `setPictureInPicture`, `showSettings`, `showControls`, `next`, `previous`, `skipIntro`, `skipOutro`, `capture`, `requestAirPlay`, `requestCast`. The landing page embeds iframes via a `VidcloudClient`, lazily loads the iframe in an IntersectionObserver and pauses it when off-screen.
- **HLS integration**: the large `hls-engine-*.js` is a bundled HLS engine; `create-player-*.js` adapts it behind an engine interface, subscribes to manifest/error/fragment events, builds engine config from HLS defaults (back-buffer length, level capping, FPS-drop capping), uses ManagedMediaSource on iOS where available, and has source-failover/loader retry handling. Kowaii uses stock `hls.js` 1.7.5 directly in `examples/embed.html` and a simpler network/media error recovery path.
- **Quality / audio / subtitles / settings**: the reference player has custom menus for quality (Auto + levels with height/bitrate), native or engine audio track selection (with language heuristics for `sub`/`dub`), subtitle selection and styling/delay, speed, volume/audio filters, sleep timer, theater/PiP/cast. It renders libass/ASS subtitles via a separate WASM/worker renderer (`ass-renderer-*.js`, `subtitles-ass-*.js`) with size caps and quality presets (`Minimal`/`Low`/`Medium`/`High`), and optionally runs an Anime4K-style WebGL upscaler (`anime4k-plan-*.js`).
- **Kowaii differences (deliberate)**: no VidCloud protocol, branding, IDs, servers, or authorization flow; no ASS WASM renderer, audio DSP filters, sleep timer, cast/AirPlay, Anime4K upscaling or chapter/skip-intro UI. Kowaii converts text subtitles to plain WebVTT and does not claim embedded ASS styling support. The player is a single readable HTML file with an exposed `window.KowaiiPlayer` hook, not a clone of the reference UI.

## 16. Limitations and unfinished work

- **No upload dashboard** by design; upload through R2 tooling/dashboard.
- **Review workflow is data/log based**: ambiguous/duplicate objects are marked `needs_review` in `SourceAsset` and logged, but there is no admin UI/endpoint to list or edit them yet. Renaming the object in R2 lets the next scan ingest it under the correct name; the old rejected source row can be cleaned up manually.
- **Subtitle styling**: ASS/SSA are converted to plain WebVTT; bitmap subtitles (PGS/DVD/DVB) are unsupported for browser playback and only reported, not converted. Original text subtitles are preserved in R2.
- **Video processing scope**: output is 8-bit SDR H.264/AAC. There is no HDR tone mapping, 10-bit pipeline, deinterlacing, frame-rate normalization, or per-title bitrate ladder yet.
- **No DRM, signed URLs, or tokenized playback**: anyone with an episode ID and the CDN URL can fetch media; add signed R2/CDN URLs if required.
- **Reprocessing cache behavior**: output URLs are stable, so a reprocessed episode overwrites existing objects; API access is gated while status is not `completed`, but an already-running direct CDN client or cached Cloudflare copy may hold the previous version until it refreshes. Use a cache purge after reprocessing if immediate consistency matters.
- **Rate limiting** is per API process (in-memory store). For multiple API replicas use edge/distributed limiting.
- **Missing originals** are flagged on `SourceAsset`; their previously processed HLS remains online and no automatic deletion is performed.
- **Hardware acceleration** is implemented for NVENC/QSV/VAAPI and validated by a test encode, but the build machine had no GPU/VAAPI device, so only the CPU path was executed end to end. VAAPI expects `/dev/dri/renderD128` inside the worker.
- **Docker/Compose/Nginx, PostgreSQL, Redis/BullMQ and real R2** were not runnable on this build machine; perform a real VM smoke test before launch.
- **Player**: ASS styling, skip intro/outro (the API has no intro/chapter markers), cast, and subtitle delay are not implemented. The “Start over” floating action is used where a skip-intro pill would otherwise sit. Native HLS fallback cannot manually switch quality and audio switching is platform-dependent.
- `examples/embed.html` loads HLS.js from jsDelivr at runtime; self-host/copy `hls.min.js` if you need a fully offline/zero-third-party player.
- The embed CSP uses `CORS_ORIGINS` as `frame-ancestors`; add every site that will iframe it. Nginx must not add an `X-Frame-Options` header that blocks the embed.
- `scripts/scan-r2.ts` and `scripts/process-episode.ts` use `tsx` (dev dependency); they are operational helpers, not required for production runtime.
- **Dependency audit note**: `npm audit` reports advisories in Prisma 6's CLI/config tooling (`deepmerge-ts`, `effect`) that are only fixed by a Prisma 7 major upgrade. The Prisma CLI is a devDependency, is only used in the one-shot `migrate` image stage against the repository's trusted schema, and is removed from the API/worker runtime image. Plan a Prisma 7 migration when convenient. BullMQ's `semver` advisory was resolved with `npm audit fix`.
