import { buildApp } from './app';
import { loadConfig, safeConfigSummary } from './config/env';
import { createRuntime } from './runtime';
import { errorMessage } from './utils/errors';

async function main(): Promise<void> {
  const config = loadConfig(process.env);
  const runtime = createRuntime(config);
  const app = await buildApp(runtime);

  if (config.scannerEnabled) runtime.scanner.start();

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    runtime.logger.info({ signal }, 'Shutting down Kowaii API');
    runtime.scanner.stop();
    try {
      await app.close();
      await runtime.close();
      process.exit(0);
    } catch (error) {
      runtime.logger.error({ error: errorMessage(error) }, 'Error during shutdown');
      process.exit(1);
    }
  };
  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));

  await app.listen({ port: config.port, host: config.host });
  runtime.logger.info(
    { ...safeConfigSummary(config), port: config.port, host: config.host },
    'Kowaii video API listening',
  );
}

main().catch((error) => {
  // Configuration errors are intentionally printed without dumping the environment.
  process.stderr.write(`Failed to start Kowaii API: ${errorMessage(error)}\n`);
  process.exit(1);
});
