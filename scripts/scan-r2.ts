import { loadConfig } from '../src/config/env';
import { createRuntime } from '../src/runtime';
import { InlineJobQueue } from '../src/jobs/inline-queue';
import { errorMessage } from '../src/utils/errors';

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  // CLI scans should finish synchronously in local mode; production uses BullMQ.
  if (config.nodeEnv !== 'production' && process.env.QUEUE_DRIVER === undefined) {
    config.queueDriver = 'inline';
    config.jobBackoffMs = Math.min(config.jobBackoffMs, 1000);
  }
  const runtime = createRuntime(config);
  try {
    const summary = await runtime.scanner.scan('manual');
    process.stdout.write(`${JSON.stringify({ scan: summary }, null, 2)}\n`);
    if (runtime.queue instanceof InlineJobQueue) {
      await runtime.queue.waitForIdle();
      const counts = await runtime.queue.getCounts();
      process.stdout.write(`${JSON.stringify({ inlineQueue: counts }, null, 2)}\n`);
    } else {
      process.stdout.write('Jobs were queued in BullMQ. Run the worker process to process them.\n');
    }
  } finally {
    await runtime.close();
  }
}

main().catch((error) => {
  process.stderr.write(`Scan failed: ${errorMessage(error)}\n`);
  process.exit(1);
});
