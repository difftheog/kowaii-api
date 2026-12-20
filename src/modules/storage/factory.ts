import type { Logger } from 'pino';
import type { AppConfig } from '../../config/env';
import { errorMessage } from '../../utils/errors';
import { LocalObjectStorage } from './local-storage';
import { R2Storage } from './r2-storage';
import type { ObjectStorage } from './types';

export function createStorage(config: AppConfig, logger: Logger): ObjectStorage {
  if (config.storageDriver === 'local') {
    return new LocalObjectStorage(config.localStorageDir);
  }
  if (!config.r2) throw new Error('R2 configuration is missing');
  return new R2Storage(
    {
      endpoint: config.r2.endpoint,
      accountId: config.r2.accountId,
      accessKeyId: config.r2.accessKeyId,
      secretAccessKey: config.r2.secretAccessKey,
      bucketName: config.r2.bucketName,
    },
    {
      onRetry: (operation, error, attempt, delayMs) => {
        logger.warn({ operation, attempt, delayMs, error: errorMessage(error) }, 'Retrying R2 storage operation');
      },
    },
  );
}
