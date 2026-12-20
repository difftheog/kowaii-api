import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { UnauthorizedError } from '../utils/errors';

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function extractToken(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;
  if (typeof authorization === 'string') {
    const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
    if (match?.[1]) return match[1].trim();
  }
  const apiKey = request.headers['x-api-key'];
  if (typeof apiKey === 'string' && apiKey.trim()) return apiKey.trim();
  return null;
}

/**
 * Constant-time API secret check (hash both values so differing lengths do
 * not leak through timingSafeEqual). Applied as an encapsulated preHandler to
 * every /api/v1/admin route.
 */
export function createAdminAuthHook(apiSecret: string) {
  const expected = digest(apiSecret);
  return async (request: FastifyRequest, _reply: FastifyReply): Promise<void> => {
    const token = extractToken(request);
    if (!token) throw new UnauthorizedError('Admin API credentials are required');
    const actual = digest(token);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new UnauthorizedError('Invalid admin API credentials');
    }
  };
}
