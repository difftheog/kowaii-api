import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { LocalObjectStorage } from '../src/modules/storage/local-storage';
import {
  buildProcessedPrefix,
  buildStagingPrefix,
  safeJoin,
  validateDiscoveryKey,
  validateObjectKey,
  validateRelativeOutputKey,
  validateStorageKey,
} from '../src/modules/storage/keys';
import { isRetryableStorageError, withRetry } from '../src/modules/storage/types';

const tempDirs: string[] = [];
async function tempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'kowaii-storage-test-'));
  tempDirs.push(dir);
  return dir;
}
afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
});

describe('object key safety', () => {
  it('accepts normal original keys', () => {
    expect(validateObjectKey('anime/Show/Season-01/Show-S01E01.mkv').ok).toBe(true);
    expect(validateDiscoveryKey('uploads/Naruto/Naruto-Episode-001.mkv', ['anime/', 'uploads/']).ok).toBe(true);
  });

  it.each([
    '',
    '/leading',
    'trailing/',
    'a//b',
    'a/./b',
    'a/../b',
    'a\\b',
    '.hidden/file.mkv',
    'a/\u0000b',
    'a/ b/file.mkv',
    `a/${'x'.repeat(1024)}.mkv`,
  ])('rejects unsafe object key %j', (key) => {
    expect(validateObjectKey(key).ok).toBe(false);
  });

  it('allows internal staging keys but rejects traversal', () => {
    expect(validateStorageKey('processed/.staging/abc/360p/index.m3u8').ok).toBe(true);
    expect(validateStorageKey('processed/.staging/../evil').ok).toBe(false);
  });

  it('rejects processed/ files and keys outside discovery prefixes', () => {
    expect(validateDiscoveryKey('processed/anime/x/master.m3u8', ['anime/', 'uploads/']).ok).toBe(false);
    expect(validateDiscoveryKey('other/x.mkv', ['anime/', 'uploads/']).ok).toBe(false);
  });

  it('validates relative output keys and safe joins', () => {
    expect(validateRelativeOutputKey('360p/segment_000.ts').ok).toBe(true);
    expect(validateRelativeOutputKey('../escape.ts').ok).toBe(false);
    expect(validateRelativeOutputKey('/absolute.ts').ok).toBe(false);
    expect(validateRelativeOutputKey('a/.hidden').ok).toBe(false);
    expect(() => safeJoin('/tmp/root', '../escape.ts')).toThrow();
  });

  it('builds safe deterministic processed/staging prefixes', () => {
    expect(buildProcessedPrefix('an_0123456789abcdef', 'ep_fedcba9876543210')).toBe(
      'processed/anime/an_0123456789abcdef/ep_fedcba9876543210',
    );
    expect(() => buildProcessedPrefix('../', 'ep_fedcba9876543210')).toThrow();
    expect(buildStagingPrefix('123e4567-e89b-12d3-a456-426614174000')).toBe(
      'processed/.staging/123e4567-e89b-12d3-a456-426614174000',
    );
    expect(() => buildStagingPrefix('../evil')).toThrow();
  });
});

describe('LocalObjectStorage', () => {
  it('supports upload, head, listing, copy, download and prefix deletion', async () => {
    const root = await tempDir();
    const storage = new LocalObjectStorage(root);
    await storage.init();
    const source = path.join(root, 'source.bin');
    await fs.writeFile(source, Buffer.from('hello world'));
    const uploaded = await storage.uploadFile('anime/Test/hello.txt', source, {
      contentType: 'text/plain',
      cacheControl: 'public, max-age=60',
    });
    expect(uploaded.size).toBe(11);
    expect(uploaded.etag).toHaveLength(32);
    expect((await storage.headObject('anime/Test/hello.txt'))?.size).toBe(11);
    const listed = await storage.listObjects('anime/');
    expect(listed.map((item) => item.key)).toEqual(['anime/Test/hello.txt']);

    await storage.copyObject('anime/Test/hello.txt', 'processed/Test/copied.txt', {
      contentType: 'text/plain',
      cacheControl: 'public, max-age=60',
    });
    expect((await storage.listObjects('processed/')).map((item) => item.key)).toEqual(['processed/Test/copied.txt']);
    const destination = path.join(root, 'download.bin');
    const downloaded = await storage.downloadToFile('processed/Test/copied.txt', destination);
    expect(downloaded.size).toBe(11);
    expect(await fs.readFile(destination, 'utf8')).toBe('hello world');

    expect(await storage.deletePrefix('processed/')).toBe(1);
    expect(await storage.headObject('processed/Test/copied.txt')).toBeNull();
  });

  it('rejects traversal keys', async () => {
    const root = await tempDir();
    const storage = new LocalObjectStorage(root);
    await storage.init();
    await expect(storage.uploadFile('../escape.bin', path.join(root, 'x'), {})).rejects.toThrow();
    expect(() => storage.resolveObjectPath('../escape')).toThrow();
  });
});

describe('storage retry policy', () => {
  it('retries transient HTTP failures and then succeeds', async () => {
    let attempts = 0;
    const value = await withRetry(
      async () => {
        attempts += 1;
        if (attempts < 3) throw Object.assign(new Error('throttled'), { $metadata: { httpStatusCode: 503 } });
        return 'ok';
      },
      { attempts: 3, baseDelayMs: 1, maxDelayMs: 2 },
    );
    expect(value).toBe('ok');
    expect(attempts).toBe(3);
  });

  it('does not retry access-denied or missing-object errors', async () => {
    const accessDenied = Object.assign(new Error('denied'), { name: 'AccessDenied' });
    expect(isRetryableStorageError(accessDenied)).toBe(false);
    expect(isRetryableStorageError(Object.assign(new Error('missing'), { name: 'NoSuchKey' }))).toBe(false);
    expect(isRetryableStorageError(Object.assign(new Error('server'), { $metadata: { httpStatusCode: 500 } }))).toBe(true);
    expect(isRetryableStorageError(Object.assign(new Error('network'), { code: 'ECONNRESET' }))).toBe(true);
  });
});