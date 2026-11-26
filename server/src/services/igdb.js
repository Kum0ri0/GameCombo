/**
 * IGDB — fiche des jeux : nom, jaquette, description, note, PEGI, plateformes, genres.
 * Authentification via Twitch (client_credentials). Doit passer par le serveur :
 * IGDB n'accepte pas les appels directs depuis le navigateur (CORS) et la clé doit rester secrète.
 */
import { ApiError, cached } from './cache.js';

const API = 'https://api.igdb.com/v4';
let token = null; // { value, expires }

async function getToken() {
  if (token && token.expires > Date.now() + 60_000) return token.value;

  const { IGDB_CLIENT_ID, IGDB_CLIENT_SECRET } = process.env;
  if (!IGDB_CLIENT_ID || !IGDB_CLIENT_SECRET) {
    throw new ApiError(503, 'IGDB non configuré : renseigne IGDB_CLIENT_ID et IGDB_CLIENT_SECRET dans server/.env');
  }
  const url = new URL('https://id.twitch.tv/oauth2/token');
  url.search = new URLSearchParams({
    client_id: IGDB_CLIENT_ID,
    client_secret: IGDB_CLIENT_SECRET,
    grant_type: 'client_credentials',
  });
  const res = await fetch(url, { method: 'POST' });
  if (!res.ok) throw new ApiError(502, `Authentification Twitch refusée (${res.status}). Vérifie tes identifiants IGDB.`);
  const data = await res.json();
  token = { value: data.access_token, expires: Date.now() + data.expires_in * 1000 };
  return token.value;
}

/** Envoie une requête Apicalypse à un endpoint IGDB. */
export async function igdb(endpoint, body, { retry = true } = {}) {
  const res = await fetch(`${API}/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': process.env.IGDB_CLIENT_ID,
      Authorization: `Bearer ${await getToken()}`,
      Accept: 'application/json',
      'Content-Type': 'text/plain',
    },
    body,
  });
  if (res.status === 401 && retry) {
    token = null; // jeton expiré : on en redemande un
    return igdb(endpoint, body, { retry: false });
  }
  if (res.status === 429 && retry) {
    await new Promise((r) => setTimeout(r, 400));
    return igdb(endpoint, body, { retry: false });
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new ApiError(502, `IGDB a répondu ${res.status} ${detail.slice(0, 200)}`);
  }
  return res.json();
}

const GAME_FIELDS = `fields name, slug, summary, storyline, total_rating, total_rating_count,
  aggregated_rating, rating, first_release_date, cover.image_id,
  platforms.id, platforms.name, platforms.abbreviation, genres.name, themes.name,
  external_games.uid, external_games.category, external_games.external_game_source,
  age_ratings.organization, age_ratings.rating_category.rating,
  age_ratings.category, age_ratings.rating, websites.url, url,
  game_modes.id, game_modes.name, collections.id, franchises.id;`;

// Filtres communs : jeux principaux, avec jaquette, sans contenu adulte (thème 42).
const BASE_WHERE = 'cover != null & version_parent = null & themes != (42)';

const esc = (s) => String(s).replace(/["\\]/g, ' ').trim();

/* ─── Normalisation ─────────────────────────────────────── */

const PEGI_LEGACY = { 1: 3, 2: 7, 3: 12, 4: 16, 5: 18 };

function extractPegi(ageRatings = []) {
  for (const ar of ageRatings) {
    // Nouveau format : organization 2 = PEGI, rating_category.rating = "PEGI 16" / "Sixteen"…
    if (ar.organization === 2 && ar.rating_category?.rating) {
      const txt = String(ar.rating_category.rating);
      const n = txt.match(/\b(3|7|12|16|18)\b/);
      if (n) return Number(n[1]);
      const words = { three: 3, seven: 7, twelve: 12, sixteen: 16, eighteen: 18 };
      const w = words[txt.toLowerCase()];
      if (w) return w;
    }
    // Ancien format (déprécié mais encore servi) : category 2 = PEGI
    if (ar.category === 2 && PEGI_LEGACY[ar.rating]) return PEGI_LEGACY[ar.rating];
  }
  return null;
}

const STORE_DOMAINS = [
  ['store.steampowered.com', 'Steam'],
  ['epicgames.com', 'Epic Games Store'],
  ['gog.com', 'GOG'],
  ['store.playstation.com', 'PlayStation Store'],
  ['playstation.com', 'PlayStation'],
  ['xbox.com', 'Xbox Store'],
  ['microsoft.com', 'Microsoft Store'],
  ['nintendo.com', 'Nintendo eShop'],
  ['nintendo.', 'Nintendo eShop'],
  ['itch.io', 'itch.io'],
  ['apps.apple.com', 'App Store'],
  ['play.google.com', 'Google Play'],
];

function extractStores(websites = []) {
  const seen = new Set();
  const out = [];
  for (const { url } of websites) {
    const match = STORE_DOMAINS.find(([d]) => url?.includes(d));
    if (match && !seen.has(match[1])) {
      seen.add(match[1]);
      out.push({ name: match[1], url });
    }
  }
  return out;
}

/* ─── Identifiants externes (pour des prix fiables, sans confusion de titre) ─── */

// Familles de plateformes à partir des identifiants IGDB
const FAMILY_BY_PLATFORM = {
  6: 'pc', 14: 'pc', 3: 'pc',
  48: 'playstation', 167: 'playstation',
  49: 'xbox', 169: 'xbox',
  130: 'switch', 508: 'switch',
};

export function platformFamilies(platforms = []) {
  return [...new Set(platforms.map((p) => FAMILY_BY_PLATFORM[p.id]).filter(Boolean))];
}

// external_game_source (nouveau) / category (ancien) : 1 = Steam, 11 = Microsoft Store
function extractExternalIds(externalGames = [], websites = []) {
  const src = (e) => e.external_game_source ?? e.category;
  const steam = externalGames.find((e) => src(e) === 1 && /^\d+$/.test(String(e.uid)));
  let xbox = externalGames.find((e) => src(e) === 11 && /^[0-9A-Z]{12}$/i.test(String(e.uid)))?.uid;
  if (!xbox) {
    // Repli : identifiant dans une URL xbox.com / microsoft.com (ex. …/store/forza/9NKX70BBCDRN)
    for (const { url } of websites) {
      const m = /(?:xbox\.com|microsoft\.com)\/.*?\/(9[0-9A-Z]{11})(?=[/?#]|$)/i.exec(url || '');
      if (m) { xbox = m[1]; break; }
    }
  }
  return { steamAppId: steam ? Number(steam.uid) : null, xboxId: xbox ? String(xbox).toUpperCase() : null };
}

export function coverUrl(imageId, size = 't_cover_big') {
  return imageId ? `https://images.igdb.com/igdb/image/upload/${size}/${imageId}.jpg` : null;
}

export function normalizeIgdb(g) {
  const rating = g.total_rating ?? g.aggregated_rating ?? g.rating ?? null;
  return {
    uid: `igdb-${g.id}`,
    source: 'igdb',
    id: g.id,
    name: g.name,
    cover: coverUrl(g.cover?.image_id),
    summary: g.summary || g.storyline || '',
    rating: rating != null ? Math.round(rating) : null,
    ratingCount: g.total_rating_count ?? 0,
    pegi: extractPegi(g.age_ratings),
    platforms: (g.platforms || []).map((p) => p.abbreviation || p.name),
    genres: [...(g.genres || []), ...(g.themes || [])].map((x) => x.name),
    genreIds: (g.genres || []).map((x) => x.id),
    themeIds: (g.themes || []).map((x) => x.id),
    platformIds: (g.platforms || []).map((x) => x.id),
    modeIds: (g.game_modes || []).map((x) => x.id),
    modes: (g.game_modes || []).map((x) => x.name),
    // Série / franchise : sert à éviter 3 jeux de la même saga (règle de diversité)
    seriesIds: [...(g.collections || []), ...(g.franchises || [])].map((x) => `${x.id}`),
    releaseDate: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString().slice(0, 10) : null,
    stores: extractStores(g.websites),
    families: platformFamilies(g.platforms),
    ...extractExternalIds(g.external_games, g.websites),
    isFree: false,
    url: g.url || null,
  };
}

/* ─── Requêtes métier ───────────────────────────────────── */

export async function getGamesByIds(ids) {
  if (!ids.length) return [];
  const raw = await igdb('games', `${GAME_FIELDS} where id = (${ids.join(',')}) & ${BASE_WHERE}; limit ${ids.length};`);
  const byId = new Map(raw.map((g) => [g.id, normalizeIgdb(g)]));
  return ids.map((id) => byId.get(id)).filter(Boolean); // conserve l'ordre demandé
}

/** Jeux tendance : classement « PopScore » d'IGDB (popularity_type 1 = visites des fiches). */
export function getTrending(limit = 12) {
  return cached(`igdb:trending:${limit}`, 60 * 60, async () => {
    const prims = await igdb(
      'popularity_primitives',
      `fields game_id, value; where popularity_type = 1; sort value desc; limit ${limit * 3};`,
    );
    const games = await getGamesByIds(prims.map((p) => p.game_id));
    return games.slice(0, limit);
  });
}

/** Sorties récentes (90 derniers jours), un minimum suivies par la communauté. */
export function getRecent(limit = 12) {
  return cached(`igdb:recent:${limit}`, 60 * 60, async () => {
    const now = Math.floor(Date.now() / 1000);
    const from = now - 90 * 24 * 3600;
    const raw = await igdb(
      'games',
      `${GAME_FIELDS} where ${BASE_WHERE} & first_release_date >= ${from} & first_release_date <= ${now}
        & (hypes > 5 | total_rating_count > 3); sort first_release_date desc; limit ${limit};`,
    );
    return raw.map(normalizeIgdb);
  });
}

/** Liste d'une catégorie, triée par popularité (nombre de notes). */
export function getByCategory({ genres, themes }, { limit = 24, offset = 0 } = {}) {
  const filters = [BASE_WHERE, 'total_rating_count > 5'];
  if (genres?.length) filters.push(`genres = (${genres.join(',')})`);
  if (themes?.length) filters.push(`themes = (${themes.join(',')})`);
  const body = `${GAME_FIELDS} where ${filters.join(' & ')}; sort total_rating_count desc; limit ${limit}; offset ${offset};`;
  return cached(`igdb:cat:${body}`, 6 * 3600, async () => (await igdb('games', body)).map(normalizeIgdb));
}

/** Recherche plein texte (barre de recherche du header). */
export function searchGames(term, limit = 20) {
  const q = esc(term);
  if (!q) return Promise.resolve([]);
  return cached(`igdb:search:${q.toLowerCase()}:${limit}`, 3600, async () => {
    const raw = await igdb('games', `search "${q}"; ${GAME_FIELDS} where ${BASE_WHERE}; limit ${limit};`);
    // IGDB trie par pertinence ; on fait remonter les jeux les plus connus à pertinence égale
    return raw.map(normalizeIgdb);
  });
}

/**
 * Candidats pour un combo.
 * Syntaxe IGDB : `genres = [a,b]` = le jeu a TOUS ces genres ; `genres = (a,b)` = AU MOINS UN.
 *  - requiredGenres / requiredThemes : critères explicites de l'utilisateur (« indé », « horreur ») → TOUS
 *  - genres / themes : simples préférences → au moins un
 *  - platforms : au moins une des plateformes demandées
 */
export async function findCandidates(
  { requiredGenres = [], requiredThemes = [], requiredModes = [], genres = [], themes = [], platforms = [], minYear },
  limit = 40,
) {
  const filters = [BASE_WHERE, 'total_rating_count > 3'];
  if (requiredGenres.length) filters.push(`genres = [${requiredGenres.join(',')}]`);
  if (requiredThemes.length) filters.push(`themes = [${requiredThemes.join(',')}]`);
  if (requiredModes.length) filters.push(`game_modes = (${requiredModes.join(',')})`);
  if (genres.length) filters.push(`genres = (${genres.join(',')})`);
  if (themes.length) filters.push(`themes = (${themes.join(',')})`);
  if (platforms.length) filters.push(`platforms = (${platforms.join(',')})`);
  if (minYear) filters.push(`first_release_date >= ${Math.floor(Date.UTC(minYear, 0, 1) / 1000)}`);
  const body = `${GAME_FIELDS} where ${filters.join(' & ')}; sort total_rating_count desc; limit ${limit};`;
  return cached(`igdb:cand:${body}`, 6 * 3600, async () => (await igdb('games', body)).map(normalizeIgdb));
}

/** Retrouve des jeux par leur titre exact suggéré par l'IA (meilleur résultat par titre). */
export async function findByTitles(titles) {
  const results = [];
  for (const t of titles.slice(0, 8)) {
    try {
      const found = await searchGames(t, 3);
      const best = found.sort((a, b) => b.ratingCount - a.ratingCount)[0];
      if (best) results.push(best);
    } catch {
      /* un titre introuvable n'empêche pas le combo */
    }
    await new Promise((r) => setTimeout(r, 260)); // reste sous 4 req/s
  }
  return results;
}

/**
 * Liste les critères obligatoires qu'un jeu NE respecte PAS (tableau vide = jeu conforme).
 * Sert à la règle n°1 « Respect des contraintes ». Les libellés sont affichés à l'utilisateur.
 */
export function failedConstraints(
  game,
  { requiredGenres = [], requiredThemes = [], requiredModes = [], platforms = [], freeOnly = false, minYear = null },
) {
  const fails = [];
  const has = (list, id) => (list || []).includes(id);
  if (freeOnly && !game.isFree) fails.push('gratuit');
  if (game.source !== 'igdb') {
    // FreeToGame ne fournit ni genres ni thèmes IGDB : impossible de garantir ces critères
    if (requiredGenres.length || requiredThemes.length) fails.push('genre / thème');
    // Les free-to-play FreeToGame sont des jeux en ligne : OK pour « multi », pas pour « solo » ou « coop »
    if (requiredModes.some((m) => m !== 2 && m !== 5)) fails.push('mode de jeu');
    if (platforms.length && !platforms.includes(6)) fails.push('plateforme');
  } else {
    if (!requiredGenres.every((id) => has(game.genreIds, id))) fails.push('genre');
    if (!requiredThemes.every((id) => has(game.themeIds, id))) fails.push('thème');
    if (requiredModes.length && !requiredModes.some((id) => has(game.modeIds, id))) fails.push('mode de jeu');
    if (platforms.length && !platforms.some((id) => has(game.platformIds, id))) fails.push('plateforme');
  }
  if (minYear && game.releaseDate && Number(game.releaseDate.slice(0, 4)) < minYear) fails.push('année');
  return fails;
}

export const matchesCriteria = (game, criteria) => failedConstraints(game, criteria).length === 0;
