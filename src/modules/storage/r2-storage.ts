import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CopyObjectCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
  type CompletedPart,
} from '@aws-sdk/client-s3';
import { createReadStream, createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { Readable } from 'node:stream';
import { contentTypeForPath, validateStorageKey } from './keys';
import {
  withRetry,
  type DownloadedObject,
  type ObjectStorage,
  type PutObjectOptions,
  type RetryOptions,
  type StoredObjectInfo,
} from './types';

export interface R2StorageConfig {
  endpoint: string;
  accountId?: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  multipartThresholdBytes?: number;
  multipartPartSizeBytes?: number;
}

export interface R2StorageOptions {
  retry?: RetryOptions;
  onRetry?: (operation: string, error: unknown, attempt: number, delayMs: number) => void;
  client?: S3Client;
}

function encodeCopySource(bucket: string, key: string): string {
  return `${bucket}/${key
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')}`;
}

function isNotFound(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return candidate.name === 'NotFound' || candidate.name === 'NoSuchKey' || candidate.$metadata?.httpStatusCode === 404;
}

/**
 * Cloudflare R2 storage through the S3-compatible API. Public playback URLs
 * are never derived from this endpoint; they always use CDN_BASE_URL.
 */
export class R2Storage implements ObjectStorage {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly retry: RetryOptions;
  private readonly multipartThreshold: number;
  private readonly multipartPartSize: number;
  private readonly onRetry?: R2StorageOptions['onRetry'];

  constructor(config: R2StorageConfig, options: R2StorageOptions = {}) {
    this.bucket = config.bucketName;
    this.client =
      options.client ??
      new S3Client({
        region: 'auto',
        endpoint: config.endpoint,
        forcePathStyle: true,
        credentials: {
          accessKeyId: config.accessKeyId,
          secretAccessKey: config.secretAccessKey,
        },
        maxAttempts: 3,
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
      });
    this.retry = options.retry ?? { attempts: 4, baseDelayMs: 500, maxDelayMs: 8000 };
    this.onRetry = options.onRetry;
    this.multipartThreshold = config.multipartThresholdBytes ?? 64 * 1024 * 1024;
    this.multipartPartSize = config.multipartPartSizeBytes ?? 8 * 1024 * 1024;
  }

  private retryOp<T>(operation: string, fn: () => Promise<T>): Promise<T> {
    return withRetry(fn, {
      ...this.retry,
      onRetry: (error, attempt, delayMs) => {
        this.onRetry?.(operation, error, attempt, delayMs);
        this.retry.onRetry?.(error, attempt, delayMs);
      },
    });
  }

  async listObjects(prefix: string): Promise<StoredObjectInfo[]> {
    const results: StoredObjectInfo[] = [];
    let continuationToken: string | undefined;
    do {
      const response = await this.retryOp('listObjects', () =>
        this.client.send(
          new ListObjectsV2Command({
            Bucket: this.bucket,
            Prefix: prefix,
            ContinuationToken: continuationToken,
          }),
        ),
      );
      for (const item of response.Contents ?? []) {
        if (!item.Key) continue;
        const keyCheck = validateStorageKey(item.Key);
        if (!keyCheck.ok) continue;
        results.push({
          key: item.Key,
          size: Number(item.Size ?? 0),
          etag: (item.ETag ?? '').replace(/^"|"$/g, ''),
          lastModified: item.LastModified ?? new Date(0),
        });
      }
      continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
    } while (continuationToken);
    return results;
  }

  async headObject(key: string): Promise<StoredObjectInfo | null> {
    const keyCheck = validateStorageKey(key);
    if (!keyCheck.ok) throw new Error(keyCheck.reason);
    try {
      const response = await this.retryOp('headObject', () =>
        this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key })),
      );
      return {
        key,
        size: Number(response.ContentLength ?? 0),
        etag: (response.ETag ?? '').replace(/^"|"$/g, ''),
        lastModified: response.LastModified ?? new Date(0),
        contentType: response.ContentType,
      };
    } catch (error) {
      if (isNotFound(error)) return null;
      throw error;
    }
  }

  async downloadToFile(key: string, destination: string): Promise<DownloadedObject> {
    const keyCheck = validateStorageKey(key);
    if (!keyCheck.ok) throw new Error(keyCheck.reason);
    const partPath = `${destination}.part`;
    await fs.mkdir(path.dirname(destination), { recursive: true });
    try {
      return await this.retryOp('downloadToFile', async () => {
        const response = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
        if (!response.Body) throw new Error(`R2 returned an empty body for ${key}`);
        await pipeline(response.Body as Readable, createWriteStream(partPath));
        const stat = await fs.stat(partPath);
        const expected = response.ContentLength;
        if (expected !== undefined && Number(expected) !== stat.size) {
          throw new Error(`Incomplete R2 download for ${key}: expected ${expected} bytes, got ${stat.size}`);
        }
        await fs.rename(partPath, destination);
        return {
          key,
          size: stat.size,
          etag: (response.ETag ?? '').replace(/^"|"$/g, ''),
          contentType: response.ContentType,
        };
      });
    } catch (error) {
      await fs.rm(partPath, { force: true }).catch(() => undefined);
      throw error;
    }
  }

  async uploadFile(key: string, sourcePath: string, options: PutObjectOptions = {}): Promise<StoredObjectInfo> {
    const keyCheck = validateStorageKey(key);
    if (!keyCheck.ok) throw new Error(keyCheck.reason);
    const stat = await fs.stat(sourcePath);
    const contentType = options.contentType ?? contentTypeForPath(key);
    if (stat.size >= this.multipartThreshold && stat.size > 0) {
      return this.uploadMultipart(key, sourcePath, stat.size, contentType, options.cacheControl);
    }
    return this.retryOp('uploadFile', async () => {
      const response = await this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: createReadStream(sourcePath),
          ContentLength: stat.size,
          ContentType: contentType,
          ...(options.cacheControl ? { CacheControl: options.cacheControl } : {}),
        }),
      );
      return {
        key,
        size: stat.size,
        etag: (response.ETag ?? '').replace(/^"|"$/g, ''),
        lastModified: new Date(),
        contentType,
      };
    });
  }

  private async uploadMultipart(
    key: string,
    sourcePath: string,
    size: number,
    contentType: string,
    cacheControl?: string,
  ): Promise<StoredObjectInfo> {
    return this.retryOp('uploadMultipart', async () => {
      const created = await this.client.send(
        new CreateMultipartUploadCommand({
          Bucket: this.bucket,
          Key: key,
          ContentType: contentType,
          ...(cacheControl ? { CacheControl: cacheControl } : {}),
        }),
      );
      if (!created.UploadId) throw new Error(`R2 did not return a multipart upload id for ${key}`);
      const uploadId = created.UploadId;
      const handle = await fs.open(sourcePath, 'r');
      try {
        const parts: CompletedPart[] = [];
        const partSize = this.multipartPartSize;
        const buffer = Buffer.allocUnsafe(partSize);
        let offset = 0;
        let partNumber = 1;
        while (offset < size) {
          const length = Math.min(partSize, size - offset);
          const { bytesRead } = await handle.read(buffer, 0, length, offset);
          if (bytesRead <= 0) throw new Error(`Unexpected EOF while reading ${sourcePath}`);
          const uploaded = await this.client.send(
            new UploadPartCommand({
              Bucket: this.bucket,
              Key: key,
              UploadId: uploadId,
              PartNumber: partNumber,
              ContentLength: bytesRead,
              Body: buffer.subarray(0, bytesRead),
            }),
          );
          if (!uploaded.ETag) throw new Error(`R2 did not return an ETag for part ${partNumber}`);
          parts.push({ PartNumber: partNumber, ETag: uploaded.ETag });
          offset += bytesRead;
          partNumber += 1;
        }
        const completed = await this.client.send(
          new CompleteMultipartUploadCommand({
            Bucket: this.bucket,
            Key: key,
            UploadId: uploadId,
            MultipartUpload: { Parts: parts },
          }),
        );
        return {
          key,
          size,
          etag: (completed.ETag ?? '').replace(/^"|"$/g, ''),
          lastModified: new Date(),
          contentType,
        };
      } catch (error) {
        await this.client
          .send(new AbortMultipartUploadCommand({ Bucket: this.bucket, Key: key, UploadId: uploadId }))
          .catch(() => undefined);
        throw error;
      } finally {
        await handle.close().catch(() => undefined);
      }
    });
  }

  async copyObject(sourceKey: string, destinationKey: string, options: PutObjectOptions = {}): Promise<void> {
    const sourceCheck = validateStorageKey(sourceKey);
    const destinationCheck = validateStorageKey(destinationKey);
    if (!sourceCheck.ok) throw new Error(sourceCheck.reason);
    if (!destinationCheck.ok) throw new Error(destinationCheck.reason);
    await this.retryOp('copyObject', async () => {
      await this.client.send(
        new CopyObjectCommand({
          Bucket: this.bucket,
          Key: destinationKey,
          CopySource: encodeCopySource(this.bucket, sourceKey),
          MetadataDirective: 'REPLACE',
          ContentType: options.contentType ?? contentTypeForPath(destinationKey),
          ...(options.cacheControl ? { CacheControl: options.cacheControl } : {}),
        }),
      );
    });
  }

  async deleteObject(key: string): Promise<void> {
    const keyCheck = validateStorageKey(key);
    if (!keyCheck.ok) throw new Error(keyCheck.reason);
    await this.retryOp('deleteObject', async () => {
      await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
    });
  }

  async deletePrefix(prefix: string): Promise<number> {
    const objects = await this.listObjects(prefix);
    let deleted = 0;
    for (let offset = 0; offset < objects.length; offset += 1000) {
      const batch = objects.slice(offset, offset + 1000);
      if (batch.length === 0) continue;
      await this.retryOp('deletePrefix', async () => {
        const response = await this.client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: { Objects: batch.map((object) => ({ Key: object.key })), Quiet: true },
          }),
        );
        if (response.Errors && response.Errors.length > 0) {
          const first = response.Errors[0];
          throw Object.assign(new Error(`R2 failed to delete ${response.Errors.length} object(s)`), {
            code: first?.Code,
            statusCode: 500,
          });
        }
      });
      deleted += batch.length;
    }
    return deleted;
  }

  async healthCheck(): Promise<void> {
    await this.retryOp('headBucket', () =>
      this.client.send(new HeadBucketCommand({ Bucket: this.bucket })),
    );
  }
}
