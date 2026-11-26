/**
 * IsThereAnyDeal — prix PC officiels (Steam, GOG, Epic, Humble, Fanatical…) dans la monnaie du pays.
 * Clé gratuite : https://isthereanydeal.com/apps/my/ (créer une app → API key).
 * Doc : https://docs.isthereanydeal.com/
 */
import { cached } from './cache.js';
import { sameTitle } from './regions.js';

const API = 'https://api.isthereanydeal.com';

export const itadConfigured = () => !!process.env.ITAD_API_KEY;

async function call(path, { params = {}, body } = {}) {
  const url = new URL(API + path);
  url.search = new URLSearchParams({ key: process.env.ITAD_API_KEY, ...params });
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`ITAD ${res.status} sur ${path}`);
  return res.json();
}

/**
 * Trouve l'identifiant ITAD d'un jeu.
 * 1. par l'appid Steam fourni par IGDB (fiable à 100 %)
 * 2. sinon par le titre, mais seulement si le titre renvoyé est bien le même jeu
 */
export function lookupGame({ name, steamAppId }) {
  const key = steamAppId ? `itad:lookup:app:${steamAppId}` : `itad:lookup:title:${name.toLowerCase()}`;
  return cached(key, 7 * 24 * 3600, async () => {
    if (steamAppId) {
      const r = await call('/games/lookup/v1', { params: { appid: steamAppId } });
      if (r.found) return { id: r.game.id, slug: r.game.slug, title: r.game.title };
    }
    const r = await call('/games/lookup/v1', { params: { title: name } });
    if (r.found && sameTitle(r.game.title, name)) return { id: r.game.id, slug: r.game.slug, title: r.game.title };
    return null;
  });
}

/** Offres PC actuelles pour un pays donné (une par boutique). */
export function getPcOffers({ name, steamAppId }, region) {
  return cached(`itad:offers:${steamAppId || name.toLowerCase()}:${region.code}`, 3 * 3600, async () => {
    const game = await lookupGame({ name, steamAppId });
    if (!game) return [];
    const [entry] = await call('/games/prices/v3', { params: { country: region.code }, body: [game.id] });
    const fallbackUrl = `https://isthereanydeal.com/game/${game.slug}/info/`;
    return (entry?.deals || [])
      .filter((d) => d.price?.currency === region.currency) // sécurité : jamais de prix dans une autre devise
      .map((d) => ({
        platform: 'pc',
        store: d.shop?.name || 'Boutique PC',
        price: d.price.amount,
        regular: d.regular?.amount ?? d.price.amount,
        cut: d.cut || 0,
        url: d.url || fallbackUrl,
      }));
  });
}
