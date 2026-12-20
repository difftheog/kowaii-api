import { loadConfig } from './config/env';
import { createRuntime } from './runtime';
import { errorMessage } from './utils/errors';

/**
 * Short-lived worker for hosts that cannot run a daemon (GitHub Actions, your PC):
 *
 *   1. scan R2 for new/changed originals (creates queued jobs)
 *   2. link new anime to AniList ids (exact title match only)
 *   3. convert queued jobs one by one until the queue is empty or time is up
 *
 * Flags: --no-scan, --max-jobs=N, --max-minutes=N
 */
function numberFlag(name: string): number | undefined {
  const arg = process.argv.find((item) => item.startsWith(`--${name}=`));
  if (!arg) return undefined;
  const value = Number(arg.split('=')[1]);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`--${name} must be a positive number`);
  return value;
}

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  if (config.queueDriver !== 'db') {
    throw new Error('worker:once drains the database queue; set QUEUE_DRIVER=db (the default)');
  }
  const runtime = createRuntime(config);
  let exitCode = 0;
  try {
    if (config.workerScan && !process.argv.includes('--no-scan')) {
      const scan = await runtime.scanner.scan('manual');
      process.stdout.write(`${JSON.stringify({ scan })}\n`);
    }
    if (config.anilistAutolink) {
      const linked = await runtime.linker.linkMissing();
      process.stdout.write(`${JSON.stringify({ anilist: linked })}\n`);
    }
    const maxMinutes = numberFlag('max-minutes');
    const maxJobs = numberFlag('max-jobs');
    const summary = await runtime.runner.run({
      ...(maxMinutes !== undefined ? { maxMs: maxMinutes * 60_000 } : {}),
      ...(maxJobs !== undefined ? { maxJobs } : {}),
    });
    process.stdout.write(`${JSON.stringify({ runner: summary })}\n`);
    if (summary.failed > 0) exitCode = 1;
  } finally {
    await runtime.close();
  }
  process.exit(exitCode);
}

main().catch((error) => {
  process.stderr.write(`worker:once failed: ${errorMessage(error)}\n`);
  process.exit(1);
});
