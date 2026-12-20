import { PrismaClient } from '@prisma/client';
import { loadConfig } from '../src/config/env';
import { createLogger } from '../src/config/logger';
import { EpisodeProcessor } from '../src/jobs/processor';
import { createStorage } from '../src/modules/storage/factory';
import { PrismaRepository } from '../src/repositories/prisma-repository';
import { errorMessage } from '../src/utils/errors';
import { newJobId } from '../src/utils/ids';

async function main(): Promise<void> {
  const episodeId = process.argv[2];
  if (!episodeId || !/^ep_[a-f0-9]{16}$/.test(episodeId)) {
    throw new Error('Usage: npm run process -- <episodeId> (expected ep_<16 hex chars>)');
  }
  const config = loadConfig(process.env);
  const logger = createLogger(config).child({ component: 'process-episode-cli' });
  const prisma = new PrismaClient({ datasourceUrl: config.databaseUrl ?? undefined });
  const repository = new PrismaRepository(prisma);
  const storage = createStorage(config, logger);
  const processor = new EpisodeProcessor(repository, storage, config, logger);
  try {
    const context = await repository.getEpisodeContext(episodeId);
    if (!context) throw new Error(`Episode not found: ${episodeId}`);
    if (!context.episode.sourceAssetId) throw new Error(`Episode ${episodeId} has no linked original video`);
    const active = await repository.findActiveJobByEpisode(episodeId);
    if (active) throw new Error(`Episode ${episodeId} already has an active job (${active.id}); wait for it or stop the worker first`);
    const job = await repository.createJob({
      id: newJobId(),
      episodeId,
      sourceAssetId: context.episode.sourceAssetId,
      maxAttempts: 1,
      reason: 'cli',
    });
    await processor.run(job.id, episodeId, 1);
    process.stdout.write(`${JSON.stringify({ success: true, jobId: job.id, episodeId }, null, 2)}\n`);
  } finally {
    await repository.close();
  }
}

main().catch((error) => {
  process.stderr.write(`Episode processing failed: ${errorMessage(error)}\n`);
  process.exit(1);
});
