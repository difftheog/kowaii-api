import type { IncomingMessage, ServerResponse } from 'node:http';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';
import { loadConfig } from '../src/config/env';
import { createRuntime, type Runtime } from '../src/runtime';

/**
 * Vercel entrypoint. Every dynamic URL (/api/v1/*, /s-1/*, /s-2/*, /s, /embed/*,
 * /healthz) is rewritten here by vercel.json; static files in ./public are served
 * by Vercel directly. The Fastify app and Prisma client are created once per warm
 * function instance and reused across requests.
 */
let cached: Promise<{ app: FastifyInstance; runtime: Runtime }> | null = null;

function boot(): Promise<{ app: FastifyInstance; runtime: Runtime }> {
  if (!cached) {
    cached = (async () => {
      const config = loadConfig({ ...process.env, SERVERLESS: 'true' });
      const runtime = createRuntime(config);
      const app = await buildApp(runtime);
      await app.ready();
      return { app, runtime };
    })().catch((error) => {
      cached = null; // let the next request retry instead of caching a failed boot
      throw error;
    });
  }
  return cached;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const { app } = await boot();
    app.server.emit('request', req, res);
  } catch (error) {
    // Configuration problems must be visible in the Vercel function logs.
    process.stderr.write(`Kowaii API failed to start: ${error instanceof Error ? error.message : String(error)}\n`);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ success: false, error: { code: 'STARTUP_FAILED', message: 'API failed to start; check the Vercel function logs' } }));
  }
}
