/**
 * Pure helpers for the embed player page. The browser bundle in /assets
 * (kowaii-player-entry.js → mount.js) expects the server to render
 * `window.__vct_e__` with the episode metadata and the *exact* route string
 * `/s?k=<base64url("<server>,<id>,<episode>,<language>")>`.
 */

export interface EmbedRoute {
  server: '1' | '2';
  id: string;
  episode: number;
  language: 'sub' | 'dub';
}

export interface EmbedNavigationPayload {
  episodeId: string;
  episodeNumber: number;
  title: string | null;
  image: string | null;
}

export type PlayerErrorCode =
  | 'ANIME_NOT_FOUND'
  | 'EPISODE_NOT_FOUND'
  | 'INVALID_EMBED'
  | 'STREAM_UNAVAILABLE'
  | 'STARTUP_ERROR';

export type PlayerPagePayload =
  | {
      route: string;
      episode: {
        episodeId: string;
        title: string;
        image: string | null;
        previous: EmbedNavigationPayload | null;
        next: EmbedNavigationPayload | null;
      };
    }
  | { route: string; error: true; errorCode: PlayerErrorCode };

export function encodeRouteKey(route: EmbedRoute): string {
  return Buffer.from(`${route.server},${route.id},${route.episode},${route.language}`, 'utf8').toString('base64url');
}

export function routeString(route: EmbedRoute): string {
  return `/s?k=${encodeRouteKey(route)}`;
}

const KEY_SHAPE = /^[A-Za-z0-9_-]{8,80}$/;
const DECODED_SHAPE = /^(1|2),([1-9]\d*),([1-9]\d*),(sub|dub)$/;

export function decodeRouteKey(key: string): EmbedRoute | null {
  if (!KEY_SHAPE.test(key)) return null;
  const decoded = Buffer.from(key, 'base64url').toString('utf8');
  const match = DECODED_SHAPE.exec(decoded);
  if (!match) return null;
  const route = buildRoute(match[1], match[2], match[3], match[4]);
  return route && encodeRouteKey(route) === key ? route : null;
}

/** Validates user-supplied pieces; ids and episode numbers must be positive safe integers. */
export function buildRoute(
  server: string | undefined,
  id: string | undefined,
  episode: string | undefined,
  language: string | undefined,
): EmbedRoute | null {
  if (server !== '1' && server !== '2') return null;
  if (language !== 'sub' && language !== 'dub') return null;
  if (!id || !episode || !/^[1-9]\d*$/.test(id) || !/^[1-9]\d*$/.test(episode)) return null;
  if (!Number.isSafeInteger(Number(id)) || !Number.isSafeInteger(Number(episode))) return null;
  return { server, id, episode: Number(episode), language };
}

/** JSON that is safe inside an inline <script> element. */
export function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderPlayerPage(title: string, payload: PlayerPagePayload): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <meta name="robots" content="noindex" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <title>${escapeHtml(title)}</title>
    <script type="module" crossorigin src="/assets/kowaii-player-entry.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/modulepreload-polyfill.js">
    <link rel="modulepreload" crossorigin href="/assets/preload-helper.js">
    <script>window.__vct_e__=${safeJson(payload)}</script>
  </head>
  <body>
    <main id="app" aria-label="kowaii"></main>
  </body>
</html>
`;
}
