import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { contentTypeForPath, validateStorageKey } from './keys';
import type { ObjectStorage, PutObjectOptions, StoredObjectInfo } from './types';

interface LocalObjectMetadata {
  etag: string;
  contentType: string;
  updatedAt: string;
  cacheControl?: string;
}

type MetadataMap = Record<string, LocalObjectMetadata>;

function encodeDiskSegment(segment: string): string {
  return encodeURIComponent(segment).replace(/[!'()*]/g, (char) => {
    return `%${char.charCodeAt(0).toString(16).toUpperCase()}`;
  });
}

function encodeDiskKey(key: string): string {
  return key.split('/').map(encodeDiskSegment).join('/');
}

/**
 * Filesystem-backed ObjectStorage for tests and local development. It mirrors
 * the subset of R2 semantics the pipeline uses (ETags, last-modified, copies,
 * prefix listing) without requiring any external service.
 */
export class LocalObjectStorage implements ObjectStorage {
  private readonly objectsDir: string;
  private readonly metadataPath: string;
  private metadataCache: MetadataMap | null = null;
  private metadataWrite: Promise<void> = Promise.resolve();

  constructor(private readonly rootDir: string) {
    this.objectsDir = path.join(rootDir, 'objects');
    this.metadataPath = path.join(rootDir, '.metadata.json');
  }

  async init(): Promise<void> {
    await fs.mkdir(this.objectsDir, { recursive: true });
  }

  private async loadMetadata(): Promise<MetadataMap> {
    if (this.metadataCache) return this.metadataCache;
    try {
      const raw = await fs.readFile(this.metadataPath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      this.metadataCache = parsed && typeof parsed === 'object' ? (parsed as MetadataMap) : {};
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      this.metadataCache = {};
    }
    return this.metadataCache;
  }

  private async saveMetadata(update: (metadata: MetadataMap) => void): Promise<void> {
    const run = this.metadataWrite.then(async () => {
      const metadata = await this.loadMetadata();
      update(metadata);
      const tempPath = `${this.metadataPath}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tempPath, JSON.stringify(metadata), 'utf8');
      await fs.rename(tempPath, this.metadataPath);
    });
    this.metadataWrite = run.catch(() => undefined);
    await run;
  }

  private resolveSafe(key: string): string {
    const check = validateStorageKey(key);
    if (!check.ok) throw new Error(check.reason ?? 'Invalid storage key');
    const encoded = encodeDiskKey(key);
    const resolved = path.resolve(this.objectsDir, ...encoded.split('/'));
    const relative = path.relative(path.resolve(this.objectsDir), resolved);
    if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new Error('Storage key escapes local object root');
    }
    return resolved;
  }

  private async md5File(filePath: string): Promise<string> {
    const hash = createHash('md5');
    await pipeline(createReadStream(filePath), hash);
    return hash.digest('hex');
  }

  private async buildInfo(key: string, filePath?: string): Promise<StoredObjectInfo> {
    const diskPath = filePath ?? this.resolveSafe(key);
    const stat = await fs.stat(diskPath);
    const metadata = (await this.loadMetadata())[key];
    const etag = metadata?.etag ?? (await this.md5File(diskPath));
    return {
      key,
      size: stat.size,
      etag,
      lastModified: stat.mtime,
      contentType: metadata?.contentType ?? contentTypeForPath(key),
    };
  }

  async listObjects(prefix: string): Promise<StoredObjectInfo[]> {
    const results: StoredObjectInfo[] = [];
    const walk = async (dir: string, keyPrefix: string): Promise<void> => {
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
        throw error;
      }
      for (const entry of entries) {
        if (entry.isDirectory()) {
          await walk(path.join(dir, entry.name), keyPrefix ? `${keyPrefix}/${entry.name}` : entry.name);
        } else if (entry.isFile()) {
          const encodedKey = keyPrefix ? `${keyPrefix}/${entry.name}` : entry.name;
          const key = encodedKey.split('/').map(decodeURIComponent).join('/');
          if (key.startsWith(prefix)) {
            const info = await this.buildInfo(key, path.join(dir, entry.name));
            results.push(info);
          }
        }
      }
    };
    await this.init();
    await walk(this.objectsDir, '');
    return results.sort((a, b) => a.key.localeCompare(b.key));
  }

  async headObject(key: string): Promise<StoredObjectInfo | null> {
    try {
      return await this.buildInfo(key);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
  }

  async downloadToFile(key: string, destination: string): Promise<StoredObjectInfo> {
    const source = this.resolveSafe(key);
    const stat = await fs.stat(source);
    const info = await this.buildInfo(key, source);
    const temp = `${destination}.part`;
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await pipeline(createReadStream(source), createWriteStream(temp));
    await fs.rename(temp, destination);
    return { ...info, size: stat.size };
  }

  async uploadFile(key: string, sourcePath: string, options: PutObjectOptions = {}): Promise<StoredObjectInfo> {
    const destination = this.resolveSafe(key);
    const stat = await fs.stat(sourcePath);
    const etag = await this.md5File(sourcePath);
    const contentType = options.contentType ?? contentTypeForPath(key);
    const temp = `${destination}.${process.pid}.${Date.now()}.upload`;
    await fs.mkdir(path.dirname(destination), { recursive: true });
    await pipeline(createReadStream(sourcePath), createWriteStream(temp));
    await fs.rename(temp, destination);
    const now = new Date();
    await this.saveMetadata((metadata) => {
      metadata[key] = {
        etag,
        contentType,
        updatedAt: now.toISOString(),
        ...(options.cacheControl ? { cacheControl: options.cacheControl } : {}),
      };
    });
    return { key, size: stat.size, etag, lastModified: now, contentType };
  }

  async copyObject(sourceKey: string, destinationKey: string, options: PutObjectOptions = {}): Promise<void> {
    const source = this.resolveSafe(sourceKey);
    const destination = this.resolveSafe(destinationKey);
    const info = await this.buildInfo(sourceKey, source);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const temp = `${destination}.${process.pid}.${Date.now()}.copy`;
    await fs.copyFile(source, temp);
    await fs.rename(temp, destination);
    await this.saveMetadata((metadata) => {
      metadata[destinationKey] = {
        etag: info.etag,
        contentType: options.contentType ?? info.contentType ?? contentTypeForPath(destinationKey),
        updatedAt: new Date().toISOString(),
        ...(options.cacheControl ? { cacheControl: options.cacheControl } : {}),
      };
    });
  }

  async deleteObject(key: string): Promise<void> {
    const target = this.resolveSafe(key);
    try {
      await fs.unlink(target);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    await this.saveMetadata((metadata) => {
      delete metadata[key];
    });
  }

  async deletePrefix(prefix: string): Promise<number> {
    const objects = await this.listObjects(prefix);
    for (const object of objects) {
      await this.deleteObject(object.key);
    }
    return objects.length;
  }

  async healthCheck(): Promise<void> {
    await this.init();
  }

  resolveObjectPath(key: string): string {
    return this.resolveSafe(key);
  }

  getRootDir(): string {
    return this.rootDir;
  }
}
