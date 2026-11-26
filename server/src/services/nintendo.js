/**
 * Nintendo eShop (Europe) — prix Switch / Switch 2.
 * ⚠ Services publics mais non documentés par Nintendo (ceux qu'utilise nintendo.com) :
 *   - recherche : searching.nintendo-europe.com → nsuid (identifiant eShop) + lien de la fiche
 *   - prix     : api.ec.nintendo.com/v1/price  → prix officiel du pays, dans sa monnaie
 * S'ils changent, la carte affiche simplement le lien eShop sans prix.
 */
import { cached } from './cache.js';
import { sameTitle } from './regions.js';

const SEARCH = 'https://searching.nintendo-europe.com';
const PRICE = 'https://api.ec.nintendo.com/v1/price';

async function findGame(name, lang) {
  return cached(`nin:search:${lang}:${name.toLowerCase()}`, 7 * 24 * 3600, async () => {
    const url = new URL(`${SEARCH}/${lang}/select`);
    url.search = new URLSearchParams({ q: name, fq: 'type:GAME', rows: '15', wt: 'json', start: '0' });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Nintendo search ${res.status}`);
    const docs = (await res.json())?.response?.docs || [];
    const doc = docs.find((d) => sameTitle(d.title, name) && d.nsuid_txt?.length);
    if (!doc) return null;
    const href = doc.url?.startsWith('http') ? doc.url : doc.url ? `https://www.nintendo.com${doc.url}` : null;
    return { nsuid: doc.nsuid_txt[0], title: doc.title, url: href, searchPrice: doc.price_lowest_f ?? doc.price_regular_f };
  });
}

const amount = (p) => (p?.raw_value != null ? Number(p.raw_value) : null);

export function getSwitchOffer(name, region) {
  if (!region.nintendoLang) return Promise.resolve(null); // région hors eShop Europe
  return cached(`nin:offer:${name.toLowerCase()}:${region.code}`, 3 * 3600, async () => {
    const game = await findGame(name, region.nintendoLang);
    if (!game) return null;

    const url = new URL(PRICE);
    url.search = new URLSearchParams({ country: region.code, lang: region.nintendoLang, ids: game.nsuid });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Nintendo price ${res.status}`);
    const p = (await res.json())?.prices?.[0];
    if (!p || p.sales_status !== 'onsale' || !p.regular_price) return null;
    if (p.regular_price.currency !== region.currency) return null;

    const regular = amount(p.regular_price);
    const price = amount(p.discount_price) ?? regular;
    return {
      platform: 'switch',
      store: 'Nintendo eShop',
      price,
      regular,
      cut: regular ? Math.round((1 - price / regular) * 100) : 0,
      url: game.url || `https://www.nintendo.com/search/?q=${encodeURIComponent(name)}`,
    };
  });
}
