import type { FastifyInstance } from 'fastify';
import type { PlaybackService } from '../playback/playback-service';
import { episodeIdParamsSchema, parseOrThrow } from '../../plugins/validation';

export function registerEpisodeRoutes(app: FastifyInstance, playback: PlaybackService): void {
  app.get('/episodes/:episodeId', async (request) => {
    const { episodeId } = parseOrThrow(episodeIdParamsSchema, request.params);
    const episode = await playback.getEpisode(episodeId);
    return { success: true, episode };
  });

  app.get('/episodes/:episodeId/servers', async (request) => {
    const { episodeId } = parseOrThrow(episodeIdParamsSchema, request.params);
    const result = await playback.getServers(episodeId);
    return { success: true, ...result };
  });

  app.get('/episodes/:episodeId/stream', async (request) => {
    const { episodeId } = parseOrThrow(episodeIdParamsSchema, request.params);
    return playback.getStream(episodeId);
  });

  app.get('/episodes/:episodeId/subtitles', async (request) => {
    const { episodeId } = parseOrThrow(episodeIdParamsSchema, request.params);
    const result = await playback.getSubtitles(episodeId);
    return { success: true, ...result };
  });
}