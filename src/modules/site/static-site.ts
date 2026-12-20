import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FastifyReply, FastifyRequest } from 'fastify';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

/**
 * Serves ./public for local development and for Docker/VM deployments. On
 * Vercel the platform serves ./public itself, so this is not registered there.
 */
export class StaticSite {
  constructor(private readonly root: string) {}

  async tryServe(request: FastifyRequest, reply: FastifyReply): Promise<boolean> {
    if (request.method !== 'GET' && request.method !== 'HEAD') return false;
    const pathname = request.url.split('?')[0] ?? '/';
    let decoded: string;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      return false;
    }
    if (decoded.includes('\0') || decoded.split('/').includes('..')) return false;
    let target = path.join(this.root, path.normalize(decoded));
    if (target !== this.root && !target.startsWith(this.root + path.sep)) return false;
    try {
      let stat = await fs.stat(target);
      if (stat.isDirectory()) {
        target = path.join(target, 'index.html');
        stat = await fs.stat(target);
      }
      if (!stat.isFile()) return false;
      const ext = path.extname(target).toLowerCase();
      const type = TYPES[ext];
      if (!type) return false;
      reply.header('Content-Type', type);
      reply.header('Content-Length', String(stat.size));
      reply.header('Cache-Control', ext === '.html' ? 'no-cache' : 'public, max-age=3600');
      reply.header('X-Content-Type-Options', 'nosniff');
      if (request.method === 'HEAD') {
        reply.send();
      } else {
        reply.send(createReadStream(target));
      }
      return true;
    } catch {
      return false;
    }
  }
}
