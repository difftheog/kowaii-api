import {
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  UploadPartCommand,
  type S3Client,
} from '@aws-sdk/client-s3';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, describe, expect, it } from 'vitest';
import { R2Storage } from '../src/modules/storage/r2-storage';

const tempDirs: string[] = [];
async function tempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'kowaii-r2-test-'));
  tempDirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

class FakeS3Client {
  calls: unknown[] = [];
  constructor(private readonly handler: (command: unknown) => Promise<unknown>) {}
  async send(command: unknown): Promise<unknown> {
    this.calls.push(command);
    return this.handler(command);
  }
}

function storageWith(client: FakeS3Client, overrides: { multipartThresholdBytes?: number; multipartPartSizeBytes?: number } = {}): R2Storage {
  return new R2Storage(
    {
      endpoint: 'https://example.r2.cloudflarestorage.com',
      accessKeyId: 'test-key',
      secretAccessKey: 'test-secret',
      bucketName: 'test-bucket',
      ...overrides,
    },
    {
      client: client as unknown as S3Client,
      retry: { attempts: 2, baseDelayMs: 1, maxDelayMs: 2 },
    },
  );
}

describe('R2Storage S3 command behavior (mocked client, no real R2 credentials)', () => {
  it('paginates ListObjectsV2 and drops unsafe keys', async () => {
    const client = new FakeS3Client(async (command) => {
      if (command instanceof ListObjectsV2Command) {
        if (!command.input.ContinuationToken) {
          return {
            IsTruncated: true,
            NextContinuationToken: 'page-2',
            Contents: [
              { Key: 'anime/Show/Season-01/Show-S01E01.mkv', Size: 10, ETag: '"a"', LastModified: new Date('2026-01-01T00:00:00Z') },
              { Key: 'anime/../escape.mkv', Size: 1, ETag: '"bad"' },
            ],
          };
        }
        return {
          IsTruncated: false,
          Contents: [{ Key: 'uploads/Other/Other-Episode-01.mp4', Size: 20, ETag: '"b"', LastModified: new Date('2026-01-02T00:00:00Z') }],
        };
      }
      throw new Error('Unexpected command');
    });
    const storage = storageWith(client);
    const objects = await storage.listObjects('anime/');
    expect(objects).toHaveLength(2);
    expect(objects[0]).toMatchObject({ key: 'anime/Show/Season-01/Show-S01E01.mkv', size: 10, etag: 'a' });
    expect(objects[1]?.key).toBe('uploads/Other/Other-Episode-01.mp4');
    expect(client.calls).toHaveLength(2);
    expect((client.calls[1] as ListObjectsV2Command).input.ContinuationToken).toBe('page-2');
  });

  it('downloads a GetObject body to disk without loading the whole file in memory', async () => {
    const dir = await tempDir();
    const destination = path.join(dir, 'download.mkv');
    const client = new FakeS3Client(async () => ({
      Body: Readable.from([Buffer.from('hello '), Buffer.from('r2')]),
      ContentLength: 8,
      ETag: '"download-etag"',
    }));
    const storage = storageWith(client);
    const result = await storage.downloadToFile('anime/Show/file.mkv', destination);
    expect(result).toMatchObject({ size: 8, etag: 'download-etag' });
    expect(await fs.readFile(destination, 'utf8')).toBe('hello r2');
  });

  it('uploads small files with the correct content type and cache control', async () => {
    const dir = await tempDir();
    const source = path.join(dir, 'index.m3u8');
    await fs.writeFile(source, '#EXTM3U\n', 'utf8');
    const client = new FakeS3Client(async (command) => {
      if (command instanceof PutObjectCommand) return { ETag: '"upload-etag"' };
      throw new Error('Unexpected command');
    });
    const storage = storageWith(client);
    const uploaded = await storage.uploadFile('processed/show/master.m3u8', source, {
      contentType: 'application/vnd.apple.mpegurl',
      cacheControl: 'public, max-age=60',
    });
    expect(uploaded.size).toBe(8);
    const input = (client.calls[0] as PutObjectCommand).input;
    expect(input.Key).toBe('processed/show/master.m3u8');
    expect(input.ContentType).toBe('application/vnd.apple.mpegurl');
    expect(input.CacheControl).toBe('public, max-age=60');
    expect(input.ContentLength).toBe(8);
  });

  it('retries a transient upload failure', async () => {
    const dir = await tempDir();
    const source = path.join(dir, 'segment.ts');
    await fs.writeFile(source, Buffer.alloc(16, 7));
    let attempts = 0;
    const client = new FakeS3Client(async (command) => {
      if (command instanceof PutObjectCommand) {
        attempts += 1;
        if (attempts === 1) throw Object.assign(new Error('temporary'), { $metadata: { httpStatusCode: 503 } });
        return { ETag: '"ok"' };
      }
      throw new Error('Unexpected command');
    });
    const storage = storageWith(client);
    await expect(
      storage.uploadFile('processed/360p/segment_000.ts', source, { contentType: 'video/mp2t' }),
    ).resolves.toMatchObject({ size: 16 });
    expect(attempts).toBe(2);
  });

  it('uses multipart uploads above the configured threshold and completes all parts', async () => {
    const dir = await tempDir();
    const source = path.join(dir, 'large.bin');
    await fs.writeFile(source, Buffer.alloc(10, 3));
    const partSizes: number[] = [];
    const client = new FakeS3Client(async (command) => {
      if (command instanceof CreateMultipartUploadCommand) return { UploadId: 'upload-1' };
      if (command instanceof UploadPartCommand) {
        partSizes.push(Number(command.input.ContentLength));
        return { ETag: `"part-${command.input.PartNumber}"` };
      }
      if (command instanceof CompleteMultipartUploadCommand) {
        expect(command.input.UploadId).toBe('upload-1');
        expect(command.input.MultipartUpload?.Parts).toEqual([
          { PartNumber: 1, ETag: '"part-1"' },
          { PartNumber: 2, ETag: '"part-2"' },
          { PartNumber: 3, ETag: '"part-3"' },
        ]);
        return { ETag: '"complete"' };
      }
      throw new Error('Unexpected command');
    });
    const storage = storageWith(client, { multipartThresholdBytes: 4, multipartPartSizeBytes: 4 });
    const result = await storage.uploadFile('processed/large.bin', source, { contentType: 'application/octet-stream' });
    expect(result).toMatchObject({ size: 10, etag: 'complete' });
    expect(partSizes).toEqual([4, 4, 2]);
  });

  it('converts CopyObject sources to encoded bucket/key paths', async () => {
    const client = new FakeS3Client(async (command) => {
      const input = (command as { input?: Record<string, unknown> }).input;
      if (input && 'CopySource' in input) {
        return {};
      }
      throw new Error('Unexpected command');
    });
    const storage = storageWith(client);
    await storage.copyObject('processed/.staging/my show/master.m3u8', 'processed/show/master.m3u8', {
      contentType: 'application/vnd.apple.mpegurl',
    });
    const input = (client.calls[0] as { input: { CopySource: string; Key: string; ContentType: string } }).input;
    expect(input.CopySource).toBe('test-bucket/processed/.staging/my%20show/master.m3u8');
    expect(input.Key).toBe('processed/show/master.m3u8');
    expect(input.ContentType).toBe('application/vnd.apple.mpegurl');
  });

  it('returns null for a missing object rather than throwing', async () => {
    const client = new FakeS3Client(async (command) => {
      if (command instanceof HeadObjectCommand) {
        throw Object.assign(new Error('not found'), { name: 'NotFound', $metadata: { httpStatusCode: 404 } });
      }
      throw new Error('Unexpected command');
    });
    const storage = storageWith(client);
    await expect(storage.headObject('processed/missing.m3u8')).resolves.toBeNull();
  });
});