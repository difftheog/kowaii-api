import type { FastifyInstance } from 'fastify';
import type { PlaybackService } from '../playback/playback-service';
import {
  animeEpisodesQuerySchema,
  animeIdParamsSchema,
  parseOrThrow,
  searchQuerySchema,
} from '../../plugins/validation';

export function registerAnimeRoutes(app: FastifyInstance, playback: PlaybackService): void {
  app.get('/search', async (request) => {
    const query = parseOrThrow(searchQuerySchema, request.query);
    const result = await playback.search(query.q, query.limit, query.offset);
    return { success: true, ...result };
  });

  app.get('/anime/:animeId', async (request) => {
    const { animeId } = parseOrThrow(animeIdParamsSchema, request.params);
    const anime = await playback.getAnime(animeId);
    return { success: true, anime };
  });

  app.get('/anime/:animeId/episodes', async (request) => {
    const { animeId } = parseOrThrow(animeIdParamsSchema, request.params);
    const { season } = parseOrThrow(animeEpisodesQuerySchema, request.query);
    const episodes = await playback.getAnimeEpisodes(animeId, season);
    return { success: true, animeId, season: season ?? null, episodes, count: episodes.length };
  });
}