import type { AppConfig } from '../../config/env';
import type { Anime, Episode, EpisodeContext, Season, SubtitleTrack } from '../../domain/types';
import { ConflictError, NotFoundError } from '../../utils/errors';
import type { ExternalIdProvider, Repository } from '../../repositories/types';

export interface PublicEpisodeSummary {
  id: string;
  animeId: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string | null;
  durationSeconds: number | null;
  poster: string | null;
  streamUrl: string;
  serversUrl: string;
}

export interface PublicAnimeDetail {
  id: string;
  title: string;
  slug: string;
  seasons: Array<{
    seasonNumber: number;
    episodes: PublicEpisodeSummary[];
  }>;
}

export interface PublicEpisodeDetail extends PublicEpisodeSummary {
  animeTitle: string;
  width: number | null;
  height: number | null;
  storyboard: string | null;
  qualities: Array<{
    quality: string;
    width: number;
    height: number;
    bandwidth: number;
    codecs: string;
    url: string;
  }>;
  audioTracks: Array<{ label: string; language: string; default: boolean; groupId: string }>;
  subtitleTracks: Array<{ label: string; language: string; default: boolean; kind: string; url: string }>;
  status: 'completed';
}

export interface StreamResponse {
  success: true;
  server: 'Kowaii';
  type: 'hls';
  episodeId: string;
  episode: {
    id: string;
    animeId: string;
    animeTitle: string;
    seasonNumber: number;
    episodeNumber: number;
    title: string | null;
    durationSeconds: number;
  };
  sources: Array<{ quality: 'auto'; url: string; type: string }>;
  qualities: Array<{
    quality: string;
    width: number;
    height: number;
    bandwidth: number;
    codecs: string;
    url: string;
  }>;
  tracks: Array<{
    label: string;
    language: string;
    /** WebVTT version (always present). */
    url: string;
    /** Original styled ASS/SSA file when the source had one; the player renders it with full styling. */
    originalUrl: string | null;
    kind: string;
    default: boolean;
  }>;
  audio: Array<{ label: string; language: string; default: boolean; groupId: string }>;
  poster: string | null;
  storyboard: string | null;
}

export interface EmbedNavigation {
  episodeId: string;
  episodeNumber: number;
  title: string | null;
  image: string | null;
}

export interface EmbedResolution {
  anime: Anime;
  season: Season;
  episode: Episode;
  playable: boolean;
  image: string | null;
  previous: EmbedNavigation | null;
  next: EmbedNavigation | null;
}

const MASTER_CONTENT_TYPE = 'application/vnd.apple.mpegurl';
const STYLED_SUBTITLE_CODECS = new Set(['ass', 'ssa']);
const ACTIVE_STATUSES = new Set(['discovered', 'queued', 'downloading', 'probing', 'transcoding', 'uploading']);

export class PlaybackService {
  constructor(
    private readonly repository: Repository,
    private readonly config: AppConfig,
  ) {}

  publicUrl(key: string): string {
    const encoded = key
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    return `${this.config.cdnBaseUrl}/${encoded}`;
  }

  private requirePlayable(context: EpisodeContext | null): EpisodeContext {
    if (!context) throw new NotFoundError('EPISODE_NOT_FOUND', 'Episode not found');
    const { episode } = context;
    if (episode.status !== 'completed') {
      if (ACTIVE_STATUSES.has(episode.status)) {
        throw new ConflictError('EPISODE_PROCESSING', 'Episode is still being processed', {
          status: episode.status,
        });
      }
      if (episode.status === 'failed') {
        throw new ConflictError('EPISODE_UNAVAILABLE', 'Episode processing failed and playback is unavailable', {
          status: episode.status,
        });
      }
      throw new ConflictError('EPISODE_UNAVAILABLE', 'Episode requires review and playback is unavailable', {
        status: episode.status,
      });
    }
    if (!episode.hlsMasterKey) {
      throw new ConflictError('STREAM_UNAVAILABLE', 'Processed HLS output is not available for this episode', {
        status: episode.status,
      });
    }
    return context;
  }

  private summary(context: EpisodeContext): PublicEpisodeSummary {
    const { episode, season } = context;
    return {
      id: episode.id,
      animeId: episode.animeId,
      seasonNumber: season.number,
      episodeNumber: episode.episodeNumber,
      title: episode.title,
      durationSeconds: episode.durationSeconds,
      poster: episode.posterKey ? this.publicUrl(episode.posterKey) : null,
      streamUrl: `/api/v1/episodes/${episode.id}/stream`,
      serversUrl: `/api/v1/episodes/${episode.id}/servers`,
    };
  }

  async search(query: string, limit: number, offset: number) {
    const result = await this.repository.searchAnime(query, limit, offset);
    return {
      items: result.items.map((item) => ({
        id: item.anime.id,
        title: item.anime.title,
        slug: item.anime.slug,
        seasonCount: item.seasonsCount,
        episodeCount: item.episodeCount,
        availableEpisodeCount: item.availableEpisodeCount,
      })),
      pagination: {
        total: result.total,
        limit,
        offset,
        hasMore: offset + result.items.length < result.total,
      },
    };
  }

  async getAnime(animeId: string): Promise<PublicAnimeDetail> {
    const summary = await this.repository.getAnimeSummary(animeId);
    if (!summary) throw new NotFoundError('ANIME_NOT_FOUND', 'Anime not found');
    const [seasons, episodes] = await Promise.all([
      this.repository.listSeasons(animeId),
      this.repository.listCompletedEpisodes(animeId),
    ]);
    const seasonById = new Map<string, Season>(seasons.map((season) => [season.id, season]));
    const grouped = new Map<number, PublicEpisodeSummary[]>();
    for (const episode of episodes) {
      const season = seasonById.get(episode.seasonId);
      if (!season) continue;
      const list = grouped.get(season.number) ?? [];
      list.push({
        id: episode.id,
        animeId: episode.animeId,
        seasonNumber: season.number,
        episodeNumber: episode.episodeNumber,
        title: episode.title,
        durationSeconds: episode.durationSeconds,
        poster: episode.posterKey ? this.publicUrl(episode.posterKey) : null,
        streamUrl: `/api/v1/episodes/${episode.id}/stream`,
        serversUrl: `/api/v1/episodes/${episode.id}/servers`,
      });
      grouped.set(season.number, list);
    }
    return {
      id: summary.anime.id,
      title: summary.anime.title,
      slug: summary.anime.slug,
      seasons: [...grouped.entries()]
        .sort(([a], [b]) => a - b)
        .map(([seasonNumber, seasonEpisodes]) => ({
          seasonNumber,
          episodes: seasonEpisodes.sort((a, b) => a.episodeNumber - b.episodeNumber),
        })),
    };
  }

  async getAnimeEpisodes(animeId: string, seasonNumber?: number): Promise<PublicEpisodeSummary[]> {
    const anime = await this.repository.findAnimeById(animeId);
    if (!anime) throw new NotFoundError('ANIME_NOT_FOUND', 'Anime not found');
    const seasons = await this.repository.listSeasons(animeId);
    const seasonById = new Map(seasons.map((season) => [season.id, season]));
    const episodes = await this.repository.listCompletedEpisodes(animeId, seasonNumber);
    return episodes
      .map((episode) => {
        const season = seasonById.get(episode.seasonId);
        if (!season) return null;
        return this.summary({
          episode,
          anime,
          season,
          sourceAsset: null,
        });
      })
      .filter((item): item is PublicEpisodeSummary => item !== null);
  }

  /**
   * Resolve the public VidCloud-style path (`/s-1/:anime/:episode/:language`)
   * to a playable Kowaii episode. Accepts a Kowaii anime ID or slug; numeric
   * AniList/MyAnimeList IDs require an external mapping and are not guessed.
   */
  async resolveCompatibleEpisode(
    animeReference: string,
    episodeNumber: number,
    seasonNumber?: number,
  ): Promise<{ animeId: string; animeTitle: string; seasonNumber: number; episode: PublicEpisodeSummary }> {
    const reference = animeReference.trim();
    const anime =
      (await this.repository.findAnimeById(reference)) ??
      (await this.repository.findAnimeBySlug(reference.toLowerCase()));
    if (!anime) throw new NotFoundError('ANIME_NOT_FOUND', 'Anime not found');
    const detail = await this.getAnime(anime.id);
    const seasons =
      seasonNumber === undefined
        ? detail.seasons
        : detail.seasons.filter((season) => season.seasonNumber === seasonNumber);
    for (const season of seasons) {
      const episode = season.episodes.find((item) => item.episodeNumber === episodeNumber);
      if (episode) {
        return {
          animeId: anime.id,
          animeTitle: anime.title,
          seasonNumber: season.seasonNumber,
          episode,
        };
      }
    }
    throw new NotFoundError('EPISODE_NOT_FOUND', 'Episode not found');
  }

  originalSubtitleUrl(track: SubtitleTrack): string | null {
    return track.originalKey && STYLED_SUBTITLE_CODECS.has(track.sourceCodec.toLowerCase())
      ? this.publicUrl(track.originalKey)
      : null;
  }

  /**
   * Resolve `/s-1/<anilistId>/<episode>/…` (provider 'anilist') or
   * `/s-2/<malId>/<episode>/…` (provider 'mal') to a Kowaii episode plus the
   * previous/next playable episodes of the same season for the player UI.
   */
  async resolveEmbed(
    provider: ExternalIdProvider,
    externalId: number,
    episodeNumber: number,
  ): Promise<EmbedResolution> {
    const found = await this.repository.findSeasonByExternalId(provider, externalId);
    if (!found) throw new NotFoundError('ANIME_NOT_FOUND', 'Anime not found');
    const { season, anime } = found;
    const episode = await this.repository.findEpisodeBySlot(
      anime.id,
      season.id,
      episodeNumber,
    );
    if (!episode) throw new NotFoundError('EPISODE_NOT_FOUND', 'Episode not found');
    const playable = episodeIsPlayable(episode);
    const siblings = (await this.repository.listCompletedEpisodes(anime.id, season.number)).filter(
      (item) => item.seasonId === season.id,
    );
    const nav = (item: Episode | undefined): EmbedNavigation | null =>
      item
        ? {
            episodeId: item.id,
            episodeNumber: item.episodeNumber,
            title: item.title,
            image: item.posterKey ? this.publicUrl(item.posterKey) : null,
          }
        : null;
    const previous = [...siblings].reverse().find((item) => item.episodeNumber < episodeNumber);
    const next = siblings.find((item) => item.episodeNumber > episodeNumber);
    return {
      anime,
      season,
      episode,
      playable,
      image: episode.posterKey ? this.publicUrl(episode.posterKey) : null,
      previous: nav(previous),
      next: nav(next),
    };
  }

  /** Public embed route for an episode, when its season has been linked to AniList/MAL. */
  async embedPathFor(episodeId: string, language: 'sub' | 'dub'): Promise<string | null> {
    const context = await this.repository.getEpisodeContext(episodeId);
    if (!context) return null;
    const { season, episode } = context;
    if (season.anilistId !== null) return `/s-1/${season.anilistId}/${episode.episodeNumber}/${language}`;
    if (season.malId !== null) return `/s-2/${season.malId}/${episode.episodeNumber}/${language}`;
    return null;
  }

  async getEpisode(episodeId: string): Promise<PublicEpisodeDetail> {
    const context = this.requirePlayable(await this.repository.getEpisodeContext(episodeId));
    const { episode, anime, season } = context;
    return {
      ...this.summary(context),
      animeTitle: anime.title,
      status: 'completed',
      width: episode.width,
      height: episode.height,
      storyboard: episode.storyboardKey ? this.publicUrl(episode.storyboardKey) : null,
      qualities: episode.qualities.map((rendition) => ({
        quality: rendition.quality,
        width: rendition.width,
        height: rendition.height,
        bandwidth: rendition.bandwidth,
        codecs: rendition.codecs,
        url: this.publicUrl(rendition.playlistKey),
      })),
      audioTracks: episode.audioTracks.map((track) => ({
        label: track.label,
        language: track.language,
        default: track.default,
        groupId: track.groupId,
      })),
      subtitleTracks: episode.subtitleTracks.map((track) => ({
        label: track.label,
        language: track.language,
        default: track.default,
        kind: track.kind,
        url: this.publicUrl(track.vttKey),
      })),
    };
  }

  async getServers(episodeId: string) {
    const context = this.requirePlayable(await this.repository.getEpisodeContext(episodeId));
    return {
      episodeId: context.episode.id,
      servers: [
        {
          id: 'kowaii',
          name: 'Kowaii',
          type: 'hls',
          available: true,
          default: true,
        },
      ],
    };
  }

  async getStream(episodeId: string): Promise<StreamResponse> {
    const context = this.requirePlayable(await this.repository.getEpisodeContext(episodeId));
    const { episode, anime, season } = context;
    const masterKey = episode.hlsMasterKey!;
    return {
      success: true,
      server: 'Kowaii',
      type: 'hls',
      episodeId: episode.id,
      episode: {
        id: episode.id,
        animeId: anime.id,
        animeTitle: anime.title,
        seasonNumber: season.number,
        episodeNumber: episode.episodeNumber,
        title: episode.title,
        durationSeconds: episode.durationSeconds ?? 0,
      },
      sources: [
        {
          quality: 'auto',
          url: this.publicUrl(masterKey),
          type: MASTER_CONTENT_TYPE,
        },
      ],
      qualities: episode.qualities.map((rendition) => ({
        quality: rendition.quality,
        width: rendition.width,
        height: rendition.height,
        bandwidth: rendition.bandwidth,
        codecs: rendition.codecs,
        url: this.publicUrl(rendition.playlistKey),
      })),
      tracks: episode.subtitleTracks.map((track) => ({
        label: track.label,
        language: track.language,
        url: this.publicUrl(track.vttKey),
        originalUrl: this.originalSubtitleUrl(track),
        kind: track.kind,
        default: track.default,
      })),
      audio: episode.audioTracks.map((track) => ({
        label: track.label,
        language: track.language,
        default: track.default,
        groupId: track.groupId,
      })),
      poster: episode.posterKey ? this.publicUrl(episode.posterKey) : null,
      storyboard: episode.storyboardKey ? this.publicUrl(episode.storyboardKey) : null,
    };
  }

  async getSubtitles(episodeId: string) {
    const context = this.requirePlayable(await this.repository.getEpisodeContext(episodeId));
    const { episode } = context;
    return {
      episodeId: episode.id,
      tracks: episode.subtitleTracks.map((track) => ({
        label: track.label,
        language: track.language,
        url: this.publicUrl(track.vttKey),
        kind: track.kind,
        default: track.default,
      })),
      unsupported: episode.unsupportedSubtitles.map((track) => ({
        label: track.label,
        language: track.language,
        codec: track.codec,
        reason: track.reason,
      })),
    };
  }
}

export function episodeIsPlayable(episode: Episode): boolean {
  return episode.status === 'completed' && episode.hlsMasterKey !== null;
}
