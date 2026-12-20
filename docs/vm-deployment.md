> **Optional / legacy.** Only for running on your own VM with Docker Compose + Redis (`QUEUE_DRIVER=bullmq`). For Vercel use `DEPLOYMENT.md`.

# Kowaii deployment — beginner checklist

## Current live deployment (18 Dec 2026)

- **API / embed:** `https://api.kowaii.bond` (Cloudflare Tunnel to the Prized box)
- **Video CDN:** `https://cdn.kowaii.bond` (R2 custom domain)
- **R2 bucket:** `kowaii-videos`
- **Host:** Prized box `raspberry` (Ubuntu 24.04, 2 vCPU, 2 GB RAM, 2 GB swap)
- **Stack:** Docker Compose — `postgres`, `redis`, `migrate`, `api`, `worker`
- **Project path on host:** `/opt/kowaii-video`
- **Cloudflare Tunnel:** `kowaii-api` (`api.kowaii.bond` → `http://localhost:3000`)
- **Keepalive:** Cloudflare Worker `kowaii-keepalive`, scheduled every 5 minutes → `https://api.kowaii.bond/healthz`
- **Pause override:** Prized pause deadline extended to 30 days (2027-01-17). Free-credit boxes still default to a 30-minute idle pause; the deadline overrides it. Renew with `prized box extend raspberry --ttl 30d -y` before it expires.
- **WAF:** `cdn.kowaii.bond` only serves `/processed/anime/`; originals are blocked
- **Credentials:** stored only in `/opt/kowaii-video/.env` (mode 600)

Live test episode:

```text
https://api.kowaii.bond/embed/ep_28a4b9feaa60213a
https://api.kowaii.bond/s-1/an_85141f77accfe260/1/sub
```

The `/s-1` and `/s-2` routes accept a Kowaii anime ID or slug and redirect to the playable embed. `embed-api.js` provides the host-page SDK.

The Prized box has ~$29 free credit, about two months running around the clock. The keepalive Worker prevents the box's 30-minute idle pause. Render free was not used because it does not include a free background worker and the workspace has no payment method.

### Current-host operations

```bash
ssh raspberry
cd /opt/kowaii-video
docker compose ps
docker compose logs -f api worker
sudo systemctl status cloudflared
curl https://api.kowaii.bond/healthz
```

The API is only published on `127.0.0.1:3000` inside the Compose network; Cloudflare Tunnel reaches it on the host. Do not open port 3000 publicly. The tunnel config is `/etc/cloudflared/config.yml` and is managed by `systemctl`:

```bash
sudo systemctl status cloudflared
sudo journalctl -u cloudflared -n 100 --no-pager
```

If the Prized box pauses, wake it and extend the deadline:

```powershell
prized resume --box raspberry --wait
prized box extend raspberry --ttl 30d -y
```

The Cloudflare Tunnel and Docker containers restart automatically when the box wakes.

The keepalive Worker is deployed from this repository:

```bash
cd cloudflare
npx wrangler@latest deploy
```

This project has two halves:

1. **Cloudflare R2** stores originals and serves the processed HLS video through `https://cdn.kowaii.bond`.
2. **A small Linux VM** runs the API, FFmpeg worker, PostgreSQL and Redis. Cloudflare cannot run this Node/FFmpeg stack directly.

Recommended VM size: **2 vCPU, 4 GB RAM, 40 GB disk**, Ubuntu 24.04 LTS. The current 2 GB host works for one concurrent FFmpeg job but will be slow for long 1080p episodes.

---

## 0. What you need

- [ ] `kowaii.bond` active in your Cloudflare account.
- [ ] A Cloudflare R2 bucket (free tier is enough to start).
- [ ] A Linux VPS with your SSH username and IP address.
- [ ] Ports 22, 80 and 443 open in the VPS firewall.
- [ ] About 15–20 minutes.

Keep the Cloudflare dashboard open in one tab. Do not paste any secret into a chat.

---

## 1. Cloudflare R2

### 1.1 Create the bucket

1. Cloudflare Dashboard → **R2 Object Storage**.
2. Create bucket: `kowaii-videos`.
3. Open bucket → **Settings**.
4. Do **not** enable the public `r2.dev` URL.
5. Under **Custom Domains**, connect `cdn.kowaii.bond`.
6. Wait until the custom domain is active.

### 1.2 Create the API token

1. R2 → **Manage R2 API Tokens** → **Create API token**.
2. Name: `kowaii-video-worker`.
3. Permission: **Object Read & Write**.
4. Scope: only the `kowaii-videos` bucket.
5. Create it and copy:
   - Access Key ID
   - Secret Access Key
   - Account ID (shown on the R2 overview page)

You will paste these into `.env` on the VM. The secret is shown once.

### 1.3 Bucket CORS

R2 → bucket → **Settings → CORS Policy**:

```json
[
  {
    "AllowedOrigins": [
      "https://api.kowaii.bond",
      "https://kowaii.bond",
      "https://www.kowaii.bond"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range", "If-Modified-Since", "If-None-Match"],
    "ExposeHeaders": [
      "Content-Length",
      "Content-Range",
      "Accept-Ranges",
      "ETag",
      "Cache-Control",
      "Content-Type"
    ],
    "MaxAgeSeconds": 86400
  }
]
```

### 1.4 Block originals at the CDN edge

The custom domain maps the whole bucket. Add a Cloudflare **WAF → Custom rules** rule for `cdn.kowaii.bond`:

```text
(http.host eq "cdn.kowaii.bond" and not starts_with(http.request.uri.path, "/processed/anime/"))
→ Block
```

Test later:

```bash
# must be blocked
curl -I "https://cdn.kowaii.bond/anime/Attack-on-Titan/Season-01/Attack-on-Titan-S01E01.mkv"

# must work after processing
curl -I "https://cdn.kowaii.bond/processed/anime/<animeId>/<episodeId>/master.m3u8"
```

---

## 2. Prepare the VPS

Log in from Windows PowerShell:

```powershell
ssh root@YOUR_VPS_IP
```

Replace `root` if your provider gives another username.

### 2.1 Update and create a deploy user

```bash
apt update && apt upgrade -y
adduser kowaii
usermod -aG sudo kowaii
rsync --archive --chown=kowaii:kowaii ~/.ssh /home/kowaii/ 2>/dev/null || true
exit
```

Reconnect:

```bash
ssh kowaii@YOUR_VPS_IP
```

### 2.2 Firewall

```bash
sudo apt install -y ufw
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Do **not** open 3000, 5432 or 6379 to the internet.

### 2.3 Install Docker

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | \
  sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker "$USER"
```

Log out and back in so the Docker group applies.

```bash
docker --version
docker compose version
```

---

## 3. Upload the project to the VM

From **Windows PowerShell** in the project folder:

```powershell
tar -czf kowaii-video-platform.tgz `
  --exclude=node_modules `
  --exclude=dist `
  --exclude=.env `
  --exclude=.work `
  --exclude=.local-r2 `
  --exclude=examples/sample .
```

Copy it:

```powershell
scp .\kowaii-video-platform.tgz kowaii@YOUR_VPS_IP:/home/kowaii/
```

On the VM:

```bash
mkdir -p /opt/kowaii-video
tar -xzf ~/kowaii-video-platform.tgz -C /opt/kowaii-video
cd /opt/kowaii-video
ls
```

If you use GitHub instead, clone the repository into `/opt/kowaii-video`.

---

## 4. Configure `.env`

On the VM:

```bash
cd /opt/kowaii-video
cp .env.example .env
openssl rand -hex 32
openssl rand -hex 24
nano .env
```

Use the first generated value for `API_SECRET`. Use the second for `POSTGRES_PASSWORD`.

Fill these values:

```env
NODE_ENV=production
TRUST_PROXY=true
CORS_ORIGINS=https://kowaii.bond,https://www.kowaii.bond
CDN_BASE_URL=https://cdn.kowaii.bond

R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=kowaii-videos
R2_ENDPOINT=

POSTGRES_USER=kowaii
POSTGRES_PASSWORD=the-long-password-you-generated
POSTGRES_DB=kowaii
DATABASE_URL=postgresql://kowaii:the-long-password-you-generated@postgres:5432/kowaii?schema=public

REDIS_URL=redis://redis:6379/0
QUEUE_DRIVER=bullmq
WORK_DIR=/data/work
SCANNER_ENABLED=true
SCAN_INTERVAL_SECONDS=300
DISCOVERY_PREFIXES=anime/,uploads/

API_SECRET=the-first-long-value-you-generated
```

Important:

- `R2_ENDPOINT` can stay blank; it is derived from `R2_ACCOUNT_ID`.
- `DATABASE_URL` password must exactly match `POSTGRES_PASSWORD`.
- If the password contains `@`, `:`, `/` or `#`, URL-encode it in `DATABASE_URL`, or use a long hexadecimal password from `openssl rand -hex 24` to avoid the problem.
- `QUEUE_DRIVER` must stay `bullmq` in production.

Secure the file:

```bash
chmod 600 .env
```

---

## 5. DNS for the API

In Cloudflare → `kowaii.bond` → **DNS → Records**:

- Type: `A`
- Name: `api`
- IPv4: `YOUR_VPS_IP`
- Proxy status: start with **DNS only** (grey cloud), so Certbot can issue the certificate.
- TTL: Auto

Wait a minute, then check from your PC:

```powershell
Resolve-DnsName api.kowaii.bond
```

After HTTPS is working you can switch it to Proxied if you want, but use Cloudflare SSL mode **Full (strict)**.

---

## 6. Start the platform

On the VM:

```bash
cd /opt/kowaii-video
docker compose build
docker compose up -d
docker compose ps
```

The `migrate` container runs the database migration and exits. `api` and `worker` should stay running.

Check:

```bash
docker compose logs --tail=100 api
docker compose logs --tail=100 worker
curl http://127.0.0.1:3000/healthz
```

Expected:

```json
{"status":"ok","service":"kowaii-video-api","version":"1.0.0"}
```

---

## 7. Nginx and HTTPS

On the VM:

```bash
sudo apt-get install -y nginx certbot
sudo systemctl stop nginx
sudo certbot certonly --standalone -d api.kowaii.bond
```

If Certbot succeeds, install the config:

```bash
sudo cp docker/nginx/kowaii-api.conf /etc/nginx/sites-available/kowaii-api.conf
sudo ln -sf /etc/nginx/sites-available/kowaii-api.conf /etc/nginx/sites-enabled/kowaii-api.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable --now nginx
```

Test:

```bash
curl https://api.kowaii.bond/healthz
curl -I https://api.kowaii.bond/embed
```

The `/embed` response must allow iframe embedding. The supplied Nginx config intentionally does not send `X-Frame-Options`.

Check renewal:

```bash
sudo certbot renew --dry-run
```

---

## 8. Upload your first anime

### Option A — rclone (recommended)

On Windows, install rclone, then:

```powershell
rclone config create r2 s3 provider=Cloudflare access_key_id=YOUR_KEY secret_access_key=YOUR_SECRET endpoint=https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com
```

Upload a folder while preserving paths:

```powershell
rclone copy "C:\Anime\Attack-on-Titan\Season-01" r2:kowaii-videos/anime/Attack-on-Titan/Season-01 -P
```

Expected R2 path:

```text
anime/Attack-on-Titan/Season-01/Attack-on-Titan-S01E01.mkv
```

Use the naming patterns:

```text
anime/Attack-on-Titan/Season-01/Attack-on-Titan-S01E01.mkv
uploads/Naruto/Naruto-Episode-001.mkv
```

Do not put originals under `processed/`.

### Option B — Cloudflare dashboard

R2 → bucket → **Upload**, then upload files. If the dashboard does not preserve your folder structure, use rclone instead.

---

## 9. Trigger processing

Wait up to five minutes, or trigger a scan:

```bash
export API_SECRET="the value from .env"

curl -X POST https://api.kowaii.bond/api/v1/admin/scan \
  -H "Authorization: Bearer $API_SECRET"
```

Watch logs:

```bash
docker compose logs -f worker
```

Check jobs:

```bash
curl -H "Authorization: Bearer $API_SECRET" \
  "https://api.kowaii.bond/api/v1/admin/jobs?limit=10"
```

Episodes go through:

```text
discovered → queued → downloading → probing → transcoding → uploading → completed
```

If a file name is ambiguous, it becomes `needs_review` instead of being guessed.

---

## 10. Find the anime and episode IDs

```bash
curl "https://api.kowaii.bond/api/v1/search?q=Attack"
```

Response contains `id` like `an_0123456789abcdef`.

Then:

```bash
curl "https://api.kowaii.bond/api/v1/anime/an_0123456789abcdef/episodes"
```

Copy the first `id` (like `ep_fedcba9876543210`) and the `streamUrl`.

Check playback:

```bash
curl "https://api.kowaii.bond/api/v1/episodes/ep_fedcba9876543210/stream"
```

The `sources[0].url` must start with:

```text
https://cdn.kowaii.bond/processed/anime/...
```

Open that `.m3u8` URL in a browser to confirm the CDN domain works.

---

## 11. Put the player on Kowaii

```html
<div style="width:100%;max-width:1100px;margin:0 auto;aspect-ratio:16/9">
  <iframe
    src="https://api.kowaii.bond/embed/ep_fedcba9876543210"
    title="Kowaii episode player"
    style="display:block;width:100%;height:100%;border:0;border-radius:18px;background:#000"
    allow="autoplay; fullscreen; picture-in-picture"
    allowfullscreen
    loading="lazy"
  ></iframe>
</div>
```

For autoplay:

```text
?autoplay=1&muted=1
```

---

## 12. Daily operations

```bash
cd /opt/kowaii-video

# Status
docker compose ps

# Logs
docker compose logs -f api worker

# Update after uploading new code
docker compose build
docker compose up -d

# Run migrations manually
docker compose run --rm migrate

# Back up PostgreSQL
mkdir -p backups
bash docker/backup.sh
```

---

## 13. Troubleshooting

| Problem | Check |
|---|---|
| API container restarts | `docker compose logs api` — usually a bad `.env` value |
| `R2_* required` error | Fill account ID/access key/secret/bucket |
| `API_SECRET must be at least 32 characters` | Generate with `openssl rand -hex 32` |
| Database authentication failed | `POSTGRES_PASSWORD` and password inside `DATABASE_URL` must match |
| Worker idle, no processing | Check R2 credentials and `docker compose logs worker`; run admin scan |
| Video stays `queued` | Redis/worker down: `docker compose ps`, logs |
| `403` on processed CDN file | WAF rule too strict or custom domain not active |
| `404` on originals via CDN | Expected; the WAF blocks originals |
| Certbot fails | `api.kowaii.bond` must point to the VM and port 80 must be open |
| Player shows processing | Wait for `completed` status in admin jobs |
| Player blank inside site | Check `CORS_ORIGINS`, R2 CORS, and that you use the `/embed/...` URL |

---

## What not to do

- Do not expose PostgreSQL (5432), Redis (6379) or the API port 3000 publicly.
- Do not commit `.env`.
- Do not put original MKV files under `processed/`.
- Do not enable the public `r2.dev` bucket URL.
- Do not paste your R2 secret or API secret into a chat or screenshot.