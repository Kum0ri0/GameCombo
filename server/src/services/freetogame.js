/**
 * FreeToGame — catalogue des jeux free-to-play (PC et navigateur).
 * Pas de clé, mais pas de CORS : on passe par le serveur. Merci de créditer FreeToGame.
 */
import { cached } from './cache.js';

const API = 'https://www.freetogame.com/api';

async function get(path, params = {}) {
  const url = new URL(API + path);
  url.search = new URLSearchParams(params);
  const res = await fetch(url);
  if (res.status === 404) return []; // FreeToGame renvoie 404 quand une catégorie est vide
  if (!res.ok) throw new Error(`FreeToGame ${res.status}`);
  return res.json();
}

const PLATFORM_LABEL = {
  'PC (Windows)': 'PC',
  'Web Browser': 'Navigateur',
  'PC (Windows), Web Browser': 'PC, Navigateur',
};

export function normalizeF2g(g) {
  const platforms = (PLATFORM_LABEL[g.platform] || g.platform || 'PC').split(', ');
  return {
    uid: `f2g-${g.id}`,
    source: 'f2g',
    id: g.id,
    name: g.title,
    cover: g.thumbnail,
    summary: g.short_description || '',
    rating: null,
    ratingCount: 0,
    pegi: null,
    platforms,
    genres: [g.genre].filter(Boolean),
    releaseDate: g.release_date || null,
    stores: [{ name: 'Site officiel (gratuit)', url: g.game_url }],
    families: ['pc'],
    isFree: true,
    url: g.freetogame_profile_url || null,
  };
}

/** Liste de jeux gratuits, éventuellement filtrée par tags (ex. ["shooter", "sci-fi"]). */
export function getFreeGames({ tags = [], sortBy = 'popularity', limit = 24, offset = 0 } = {}) {
  return cached(`f2g:list:${tags.join('.')}:${sortBy}`, 6 * 3600, async () => {
    const data = tags.length > 1
      ? await get('/filter', { tag: tags.join('.'), platform: 'all' })
      : await get('/games', { ...(tags[0] ? { category: tags[0] } : {}), 'sort-by': sortBy });
    return Array.isArray(data) ? data.map(normalizeF2g) : [];
  }).then((all) => all.slice(offset, offset + limit));
}
