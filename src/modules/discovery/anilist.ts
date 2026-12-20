import type { Logger } from 'pino';
import type { Repository } from '../../repositories/types';
import { errorMessage } from '../../utils/errors';

const ENDPOINT = 'https://graphql.anilist.co';
const QUERY = `query ($search: String) {
  Page(perPage: 8) {
    media(search: $search, type: ANIME) {
      id
      idMal
      format
      title { romaji english native }
      synonyms
    }
  }
}`;

interface AniListMedia {
  id: number;
  idMal: number | null;
  format: string | null;
  title: { romaji: string | null; english: string | null; native: string | null };
  synonyms: string[] | null;
}

export function normalizeTitle(value: string): string {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Links season 1 of each new anime to AniList/MyAnimeList ids so the
 * `/s-1/<anilistId>/…` embed URLs work without manual setup. Only an exact
 * (normalised) title match on a TV series is accepted; anything else is left
 * for `POST /api/v1/admin/seasons/:seasonId/link`. Later seasons are never
 * guessed because AniList models each season as a separate entry.
 */
export class AniListLinker {
  constructor(
    private readonly repository: Repository,
    private readonly logger: Logger,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async linkMissing(): Promise<{ checked: number; linked: number }> {
    const pending = (await this.repository.listSeasonsMissingExternalIds()).filter(
      (item) => item.season.number === 1 && item.season.anilistId === null,
    );
    let linked = 0;
    for (const { season, anime } of pending) {
      try {
        const media = await this.search(anime.title);
        const match = this.pickExact(anime.title, media);
        if (!match) {
          this.logger.info({ anime: anime.title }, 'No exact AniList match; link it manually if you need /s-1 URLs');
          continue;
        }
        await this.repository.setSeasonExternalIds(season.id, {
          anilistId: match.id,
          ...(match.idMal && season.malId === null ? { malId: match.idMal } : {}),
        });
        linked += 1;
        this.logger.info({ anime: anime.title, anilistId: match.id, malId: match.idMal }, 'Linked season to AniList');
      } catch (error) {
        // Includes EXTERNAL_ID_IN_USE conflicts; never abort the whole run.
        this.logger.warn({ anime: anime.title, error: errorMessage(error) }, 'AniList link skipped');
      }
    }
    return { checked: pending.length, linked };
  }

  private async search(title: string): Promise<AniListMedia[]> {
    const response = await this.fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: { search: title } }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`AniList responded ${response.status}`);
    const body = (await response.json()) as { data?: { Page?: { media?: AniListMedia[] } } };
    return body.data?.Page?.media ?? [];
  }

  private pickExact(title: string, media: AniListMedia[]): AniListMedia | null {
    const wanted = normalizeTitle(title);
    if (!wanted) return null;
    const matches = media.filter((item) => {
      if (item.format !== 'TV' && item.format !== 'TV_SHORT') return false;
      const names = [item.title.romaji, item.title.english, item.title.native, ...(item.synonyms ?? [])];
      return names.some((name) => name && normalizeTitle(name) === wanted);
    });
    return matches.length === 1 ? (matches[0] ?? null) : null;
  }
}
