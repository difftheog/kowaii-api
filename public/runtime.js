/*
 * Kowaii player runtime.
 *
 * The player bundle waits for `window.__oct.open(episodeId)` and expects a list of
 * "entries" ({ source, tracks, storyboard, font, intro_*_ms, outro_*_ms }).
 * This implementation reads them from the Kowaii API (same origin as the page):
 *
 *   GET /api/v1/episodes/:episodeId/stream
 *
 * Video, subtitle and thumbnail bytes are never proxied; the API only returns
 * their CDN URLs.
 */
(function () {
  'use strict';

  var ID = /^[A-Za-z0-9_-]{3,64}$/;

  function fail(message, code) {
    var error = new Error(message);
    error.code = code;
    return error;
  }

  function entryFrom(stream) {
    var master = stream.sources && stream.sources[0];
    if (!master || !master.url) throw fail('No video sources found', 'STREAM_UNAVAILABLE');

    var tracks = (stream.tracks || []).map(function (track) {
      return {
        kind: track.kind || 'captions',
        label: track.label,
        // The player renders .ass/.ssa with full styling and falls back to WebVTT.
        url: track.originalUrl || track.url,
        vtt_url: track.url,
        default: track.default === true,
      };
    });

    return {
      // One HLS master carries every audio language; "both" lets the player pick
      // the Japanese (sub) or English (dub) audio rendition itself.
      source: [{ src: master.url, label: 'both' }],
      tracks: tracks,
      storyboard: stream.storyboard || undefined,
      font: [],
    };
  }

  async function open(episodeId) {
    if (typeof episodeId !== 'string' || !ID.test(episodeId)) {
      throw fail('Invalid episode id', 'INVALID_EPISODE');
    }
    var response = await fetch('/api/v1/episodes/' + encodeURIComponent(episodeId) + '/stream', {
      headers: { accept: 'application/json' },
      credentials: 'omit',
    });
    var body = null;
    try {
      body = await response.json();
    } catch (_) {
      /* handled below */
    }
    if (!response.ok || !body || body.success !== true) {
      var code = body && body.error && body.error.code;
      throw fail((body && body.error && body.error.message) || 'Unable to load video', code || 'STREAM_UNAVAILABLE');
    }
    return [entryFrom(body)];
  }

  window.__oct = Object.freeze({ open: open });
})();
