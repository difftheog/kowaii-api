import { z } from 'zod';
import { ValidationError } from '../utils/errors';

export function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => ({
      path: issue.path.map((part) => String(part)).join('.'),
      message: issue.message,
    }));
    throw new ValidationError('Request validation failed', issues);
  }
  return result.data;
}

export const animeIdParamsSchema = z.object({
  animeId: z.string().regex(/^an_[a-f0-9]{16}$/, 'Invalid anime id'),
});

export const episodeIdParamsSchema = z.object({
  episodeId: z.string().regex(/^ep_[a-f0-9]{16}$/, 'Invalid episode id'),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().max(100, 'Search query must be 100 characters or fewer').default(''),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
});

export const animeEpisodesQuerySchema = z.object({
  season: z.coerce.number().int().min(1).max(100).optional(),
});

export const seasonIdParamsSchema = z.object({
  seasonId: z.string().regex(/^se_[a-f0-9]{16}$/, 'Invalid season id'),
});

// null unlinks; omitted leaves the value unchanged.
export const seasonLinkBodySchema = z
  .object({
    anilistId: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable().optional(),
    malId: z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable().optional(),
  })
  .refine((value) => value.anilistId !== undefined || value.malId !== undefined, {
    message: 'Provide anilistId and/or malId',
  });

export const adminJobsQuerySchema = z.object({
  status: z
    .enum(['discovered', 'queued', 'downloading', 'probing', 'transcoding', 'uploading', 'completed', 'failed', 'needs_review'])
    .optional(),
  episodeId: z.string().regex(/^ep_[a-f0-9]{16}$/, 'Invalid episode id').optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(1_000_000).default(0),
});
