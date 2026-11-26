/**
 * Prix d'un jeu pour une région : rassemble toutes les boutiques selon les plateformes du jeu.
 *   PC          → IsThereAnyDeal (ou CheapShark en secours, seulement pour les États-Unis en USD)
 *   Switch      → Nintendo eShop Europe
 *   Xbox        → Microsoft Store
 *   PlayStation → lien vers le PlayStation Store (aucune API de prix gratuite)
 * Chaque source est indépendante : si l'une tombe, les autres s'affichent quand même.
 */
import { getRegion } from './regions.js';
import { getPcOffers, itadConfigured } from './itad.js';
import { getSwitchOffer } from './nintendo.js';
import { getXboxOffer } from './xbox.js';
import { getPriceByTitle } from './cheapshark.js';

const PS_LOCALE = (region) => region.locale.toLowerCase();

async function pcOffers(game, region) {
  if (itadConfigured()) return getPcOffers(game, region);
  if (region.currency !== 'USD') return { unavailable: 'nokey' };
  // Secours sans clé ITAD : CheapShark ne connaît que les prix US en dollars
  const cs = await getPriceByTitle(game.name);
  return (cs?.deals || []).map((d) => ({
    platform: 'pc', store: d.store, price: d.price, regular: d.normalPrice ?? d.price, cut: d.savings || 0, url: d.url,
  }));
}

/** Liens officiels connus par IGDB, utilisés quand on n'a pas de prix. */
function storeLink(game, platform, region) {
  const byName = {
    playstation: ['PlayStation Store', 'PlayStation'],
    xbox: ['Xbox Store', 'Microsoft Store'],
    switch: ['Nintendo eShop'],
  }[platform];
  const known = (game.stores || []).find((s) => byName.includes(s.name));
  if (known) return known.url;
  const q = encodeURIComponent(game.name);
  if (platform === 'playstation') return `https://store.playstation.com/${PS_LOCALE(region)}/search/${q}`;
  if (platform === 'xbox') return `https://www.xbox.com/${region.locale}/search?q=${q}`;
  return `https://www.nintendo.com/search/?q=${q}`; // redirige vers l'eShop du pays
}

/** Pour les jeux enregistrés avant l'ajout des familles : on les devine depuis les noms de plateformes. */
function guessFamilies(platforms = []) {
  const f = new Set();
  for (const p of platforms.map((x) => String(x).toLowerCase())) {
    if (/^(pc|mac|linux|win)/.test(p)) f.add('pc');
    if (/^ps\d|playstation/.test(p)) f.add('playstation');
    if (/xbox|xone|xsx|series/.test(p)) f.add('xbox');
    if (/switch/.test(p)) f.add('switch');
  }
  return f.size ? [...f] : ['pc'];
}

export async function getGamePrices(rawGame, regionCode) {
  const region = getRegion(regionCode);
  const game = {
    name: String(rawGame.name || '').slice(0, 150),
    steamAppId: Number(rawGame.steamAppId) || null,
    xboxId: /^[0-9A-Z]{12}$/i.test(rawGame.xboxId || '') ? rawGame.xboxId.toUpperCase() : null,
    families: Array.isArray(rawGame.families) && rawGame.families.length
      ? rawGame.families
      : guessFamilies(Array.isArray(rawGame.platforms) ? rawGame.platforms : []),
    stores: Array.isArray(rawGame.stores) ? rawGame.stores : [],
  };

  const has = (f) => game.families.includes(f);
  const jobs = {
    pc: has('pc') ? pcOffers(game, region) : null,
    switch: has('switch') ? getSwitchOffer(game.name, region) : null,
    xbox: has('xbox') ? getXboxOffer(game, region) : null,
  };

  const offers = [];
  const status = {};
  await Promise.all(
    Object.entries(jobs).map(async ([platform, job]) => {
      if (!job) return;
      try {
        const r = await job;
        if (r?.unavailable) {
          status[platform] = r.unavailable;
          return;
        }
        const list = (Array.isArray(r) ? r : [r]).filter(Boolean);
        offers.push(...list);
        status[platform] = list.length ? 'ok' : 'notfound';
      } catch (e) {
        console.warn(`[prix] ${platform} « ${game.name} » :`, e.message);
        status[platform] = 'error';
      }
    }),
  );

  // PC sans prix (pas de clé ITAD, jeu introuvable…) : lien Steam ou boutique officielle connue
  if (has('pc') && !offers.some((o) => o.platform === 'pc')) {
    const pcStore = game.stores.find((s) => ['Steam', 'GOG', 'Epic Games Store', 'itch.io'].includes(s.name));
    const url = game.steamAppId ? `https://store.steampowered.com/app/${game.steamAppId}/` : pcStore?.url;
    if (url) offers.push({ platform: 'pc', store: game.steamAppId ? 'Steam' : pcStore.name, price: null, url });
  }

  // Consoles sans prix : on donne au moins le lien officiel
  for (const platform of ['playstation', 'xbox', 'switch']) {
    if (!has(platform) || offers.some((o) => o.platform === platform)) continue;
    const url = storeLink(game, platform, region);
    if (url) offers.push({ platform, store: { playstation: 'PlayStation Store', xbox: 'Xbox Store', switch: 'Nintendo eShop' }[platform], price: null, url });
    if (platform === 'playstation') status.playstation = 'link';
  }

  // Une offre par boutique et par plateforme, la moins chère en premier
  const unique = new Map();
  for (const o of offers) {
    const k = `${o.platform}:${o.store}`;
    if (!unique.has(k) || (o.price ?? Infinity) < (unique.get(k).price ?? Infinity)) unique.set(k, o);
  }
  const sorted = [...unique.values()].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));

  return {
    region: region.code,
    currency: region.currency,
    lowest: sorted.find((o) => o.price != null) || null,
    offers: sorted,
    status,
  };
}
