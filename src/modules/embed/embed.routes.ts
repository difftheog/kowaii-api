import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { AppConfig } from '../../config/env';
import { AppError, NotFoundError } from '../../utils/errors';
import type { PlaybackService } from '../playback/playback-service';
import {
  buildRoute,
  decodeRouteKey,
  renderPlayerPage,
  routeString,
  type EmbedRoute,
  type PlayerErrorCode,
  type PlayerPagePayload,
} from './player-page';

function frameAncestors(config: AppConfig): string {
  const list = config.embedFrameAncestors;
  return list === '*' ? '*' : list.join(' ');
}

function sendPage(
  reply: FastifyReply,
  config: AppConfig,
  status: number,
  title: string,
  payload: PlayerPagePayload,
): void {
  reply
    .code(status)
    .header('Content-Type', 'text/html; charset=utf-8')
    .header(
      'Cache-Control',
      status === 200 ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' : 'no-store',
    )
    .header('X-Content-Type-Options', 'nosniff')
    .header('Referrer-Policy', 'strict-origin-when-cross-origin')
    .header('Content-Security-Policy', `frame-ancestors ${frameAncestors(config)}`)
    .send(renderPlayerPage(title, payload));
}

const ERROR_STATUS: Record<PlayerErrorCode, number> = {
  ANIME_NOT_FOUND: 404,
  EPISODE_NOT_FOUND: 404,
  INVALID_EMBED: 404,
  STREAM_UNAVAILABLE: 503,
  STARTUP_ERROR: 503,
};

/**
 * Embed player surface (the UI is the static bundle in /assets):
 *
 *   GET /s-1/:anilistId/:episode/:language   AniList id
 *   GET /s-2/:malId/:episode/:language       MyAnimeList id
 *   GET /s?k=…                               opaque form used by the prev/next buttons
 *   GET /embed/:episodeId                    redirect for a Kowaii episode id
 *
 * Each returns the player HTML with `window.__vct_e__` rendered server-side.
 */
export function registerEmbedRoutes(app: FastifyInstance, config: AppConfig, playback: PlaybackService): void {
  const fail = (reply: FastifyReply, route: string, code: PlayerErrorCode): void =>
    sendPage(reply, config, ERROR_STATUS[code], 'Kowaii', { route, error: true, errorCode: code });

  const render = async (request: FastifyRequest, route: EmbedRoute | null, reply: FastifyReply): Promise<void> => {
    if (!route) return fail(reply, '', 'INVALID_EMBED');
    const key = routeString(route);
    try {
      const resolved = await playback.resolveEmbed(
        route.server === '1' ? 'anilist' : 'mal',
        Number(route.id),
        route.episode,
      );
      if (!resolved.playable) return fail(reply, key, 'STREAM_UNAVAILABLE');
      const title = resolved.episode.title ?? resolved.anime.title;
      const withTitle = <T extends { title: string | null } | null>(item: T) =>
        item ? { ...item, title: item.title ?? resolved.anime.title } : item;
      sendPage(reply, config, 200, `${title} — Kowaii`, {
        route: key,
        episode: {
          episodeId: resolved.episode.id,
          title,
          image: resolved.image,
          previous: withTitle(resolved.previous),
          next: withTitle(resolved.next),
        },
      });
    } catch (error) {
      if (error instanceof NotFoundError) {
        return fail(reply, key, error.code === 'ANIME_NOT_FOUND' ? 'ANIME_NOT_FOUND' : 'EPISODE_NOT_FOUND');
      }
      if (error instanceof AppError) return fail(reply, key, 'STREAM_UNAVAILABLE');
      request.log.error({ err: error }, 'Embed page failed');
      return fail(reply, key, 'STARTUP_ERROR');
    }
  };

  const handler = async (request: FastifyRequest, reply: FastifyReply, server: '1' | '2'): Promise<void> => {
    const params = request.params as { id?: string; episode?: string; language?: string };
    return render(request, buildRoute(server, params.id, params.episode, params.language?.toLowerCase()), reply);
  };

  const options = { config: { rateLimit: false } } as const;
  app.get('/s-1/:id/:episode/:language', options, (request, reply) => handler(request, reply, '1'));
  app.get('/s-2/:id/:episode/:language', options, (request, reply) => handler(request, reply, '2'));
  app.get('/s', options, (request, reply) => {
    const key = (request.query as { k?: unknown }).k;
    return render(request, typeof key === 'string' ? decodeRouteKey(key) : null, reply);
  });

  app.get('/embed/:episodeId', options, async (request, reply) => {
    const { episodeId } = request.params as { episodeId: string };
    const query = request.query as { language?: string; autostart?: string; ts?: string };
    if (!/^ep_[a-f0-9]{16}$/.test(episodeId)) return fail(reply, '', 'INVALID_EMBED');
    const language = query.language === 'dub' ? 'dub' : 'sub';
    const path = await playback.embedPathFor(episodeId, language);
    if (!path) return fail(reply, '', 'EPISODE_NOT_FOUND');
    const search = new URLSearchParams({ autostart: query.autostart === '1' ? '1' : '0' });
    if (query.ts !== undefined && /^\d+(?:\.\d{1,3})?$/.test(query.ts) && Number(query.ts) <= 604800) {
      search.set('ts', query.ts);
    }
    reply.header('Cache-Control', 'no-store');
    return reply.redirect(`${path}?${search.toString()}`);
  });
}
