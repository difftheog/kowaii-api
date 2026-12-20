-- AniList / MyAnimeList ids for the /s-1 and /s-2 embed URLs.
ALTER TABLE "Season" ADD COLUMN "anilistId" INTEGER;
ALTER TABLE "Season" ADD COLUMN "malId" INTEGER;
CREATE UNIQUE INDEX "Season_anilistId_key" ON "Season"("anilistId");
CREATE UNIQUE INDEX "Season_malId_key" ON "Season"("malId");

-- Database-backed job queue (replaces Redis/BullMQ when running on Vercel).
ALTER TABLE "ProcessingJob" ADD COLUMN "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "ProcessingJob" ADD COLUMN "runnerId" TEXT;
ALTER TABLE "ProcessingJob" ADD COLUMN "heartbeatAt" TIMESTAMP(3);
CREATE INDEX "ProcessingJob_status_availableAt_idx" ON "ProcessingJob"("status", "availableAt");
