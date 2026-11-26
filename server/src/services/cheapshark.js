/**
 * CheapShark — prix PC et boutiques (Steam, GOG, Humble, Fanatical…).
 * Pas de clé. Prix en dollars US. Merci de garder le lien vers CheapShark (conditions d'usage).
 */
import { cached } from './cache.js';

const API = 'https://www.cheapshark.com/api/1.0';
const SITE = 'https://www.cheapshark.com';

async function get(path, params = {}) {
  const url = new URL(API + path);
  url.search = new URLSearchParams(params);
  const res = await fetch(url, { headers: { 'User-Agent': 'GameCombo/1.0' } });
  if (!res.ok) throw new Error(`CheapShark ${res.status}`);
  return res.json();
}

/** Liste des boutiques (nom + logo), mise en cache 24 h. */
export function getStores() {
  return cached('cs:stores', 24 * 3600, async () => {
    const list = await get('/stores');
    return Object.fromEntries(
      list.map((s) => [s.storeID, { name: s.storeName, icon: SITE + s.images.icon, active: !!s.isActive }]),
    );
  });
}

const normalizeTitle = (t) =>
  t.toLowerCase().replace(/[™®©:’'!.,\-–—]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Prix d'un jeu par son titre. Renvoie null si le jeu n'est pas vendu sur PC.
 * { currency, lowest: { price, normalPrice, savings, store, url }, deals: [...] }
 */
export function getPriceByTitle(title) {
  return cached(`cs:price:${normalizeTitle(title)}`, 6 * 3600, async () => {
    const [stores, deals] = await Promise.all([
      getStores(),
      get('/deals', { title, exact: 1, sortBy: 'Price', pageSize: 15 }),
    ]);

    // « exact » est parfois strict sur la ponctuation : on retente en recherche large
    let list = deals;
    if (!list.length) {
      const loose = await get('/deals', { title, sortBy: 'Price', pageSize: 30 });
      const target = normalizeTitle(title);
      list = loose.filter((d) => normalizeTitle(d.title) === target);
    }
    if (!list.length) return null;

    // Un seul deal par boutique (le moins cher)
    const byStore = new Map();
    for (const d of list) {
      const prev = byStore.get(d.storeID);
      if (!prev || Number(d.salePrice) < Number(prev.salePrice)) byStore.set(d.storeID, d);
    }
    const formatted = [...byStore.values()]
      .filter((d) => stores[d.storeID]?.active !== false)
      .sort((a, b) => a.salePrice - b.salePrice)
      .map((d) => ({
        price: Number(d.salePrice),
        normalPrice: Number(d.normalPrice),
        savings: Math.round(Number(d.savings)),
        store: stores[d.storeID]?.name ?? 'Boutique',
        storeIcon: stores[d.storeID]?.icon ?? null,
        url: `${SITE}/redirect?dealID=${encodeURIComponent(d.dealID)}`,
      }));

    return { currency: 'USD', lowest: formatted[0], deals: formatted.slice(0, 5) };
  });
}
