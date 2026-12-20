export interface StoredObjectInfo {
  key: string;
  size: number;
  etag: string;
  lastModified: Date;
  contentType?: string;
}

export interface DownloadedObject {
  key: string;
  size: number;
  etag: string;
  contentType?: string;
}

export interface PutObjectOptions {
  contentType?: string;
  cacheControl?: string;
}

/**
 * Minimal storage contract needed by discovery and transcoding. The R2
 * implementation uses the S3-compatible API; LocalObjectStorage is a
 * filesystem-backed stand-in for tests and local development only.
 */
export interface ObjectStorage {
  listObjects(prefix: string): Promise<StoredObjectInfo[]>;
  headObject(key: string): Promise<StoredObjectInfo | null>;
  downloadToFile(key: string, destination: string): Promise<DownloadedObject>;
  uploadFile(key: string, sourcePath: string, options?: PutObjectOptions): Promise<StoredObjectInfo>;
  copyObject(sourceKey: string, destinationKey: string, options?: PutObjectOptions): Promise<void>;
  deleteObject(key: string): Promise<void>;
  deletePrefix(prefix: string): Promise<number>;
  healthCheck(): Promise<void>;
}

export interface RetryOptions {
  attempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  onRetry?: (error: unknown, attempt: number, delayMs: number) => void;
}

export function isRetryableStorageError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as {
    name?: string;
    code?: string;
    statusCode?: number;
    $metadata?: { httpStatusCode?: number };
    $retryable?: unknown;
  };
  const name = candidate.name ?? '';
  const code = candidate.code ?? '';
  const status = candidate.$metadata?.httpStatusCode ?? candidate.statusCode;
  if (['NoSuchKey', 'NoSuchBucket', 'AccessDenied', 'InvalidAccessKeyId', 'SignatureDoesNotMatch'].includes(name)) {
    return false;
  }
  if (status !== undefined) {
    return status === 408 || status === 409 || status === 425 || status === 429 || status >= 500;
  }
  if (candidate.$retryable) return true;
  return [
    'ECONNRESET',
    'ECONNREFUSED',
    'ETIMEDOUT',
    'EPIPE',
    'EAI_AGAIN',
    'ENOTFOUND',
    'UND_ERR_CONNECT_TIMEOUT',
    'UND_ERR_SOCKET',
    'TimeoutError',
    'AbortError',
  ].includes(code) || ['TimeoutError', 'RequestTimeout', 'NetworkingError', 'ThrottlingException'].includes(name);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    // Keep the event loop alive: awaited retry/backoff delays are active work.
    setTimeout(resolve, ms);
  });
}

export async function withRetry<T>(operation: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const attempts = Math.max(1, options.attempts ?? 4);
  const baseDelayMs = options.baseDelayMs ?? 500;
  const maxDelayMs = options.maxDelayMs ?? 8000;
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt >= attempts || !isRetryableStorageError(error)) throw error;
      const delayMs = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
      options.onRetry?.(error, attempt, delayMs);
      await sleep(delayMs);
    }
  }
  throw lastError;
}
