import { pino, type Logger } from 'pino';
import type { AppConfig } from './env';

export function createLogger(config: Pick<AppConfig, 'logLevel' | 'nodeEnv'>): Logger {
  return pino({
    level: config.logLevel,
    base: { service: 'kowaii-video-api', env: config.nodeEnv },
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers["x-api-key"]',
        'headers.authorization',
        'headers["x-api-key"]',
        'apiSecret',
        '*.apiSecret',
        'secretAccessKey',
        '*.secretAccessKey',
        'R2_SECRET_ACCESS_KEY',
        'DATABASE_URL',
        'DIRECT_URL',
        'REDIS_URL',
        'WORKER_GITHUB_TOKEN',
        '*.token',
      ],
      censor: '[REDACTED]',
    },
  });
}

export function createSilentLogger(): Logger {
  return pino({ level: 'silent' });
}
