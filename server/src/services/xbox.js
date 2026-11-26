/**
 * Microsoft Store / Xbox — prix Xbox One / Series dans la monnaie du pays.
 * ⚠ Catalogue public mais non documenté (celui qu'utilise xbox.com) :
 *   - displaycatalog.mp.microsoft.com/v7.0/products?bigIds=… → prix par marché
 *   - productFamilies/autosuggest → retrouver l'identifiant à partir du titre
 * L'identifiant vient en priorité d'IGDB (plus fiable que la recherche par titre).
 * S'il change, la carte affiche simplement le lien Xbox Store sans prix.
 */
import { cached } from './cache.js';
import { sameTitle } from './regions.js';

const CATALOG = 'https://displaycatalog.mp.microsoft.com/v7.0';

async function findProductId(name, region) {
  return cached(`xbox:search:${region.code}:${name.toLowerCase()}`, 7 * 24 * 3600, async () => {
    const url = new URL(`${CATALOG}/productFamilies/autosuggest`);
    url.search = new URLSearchParams({
      market: region.code,
      languages: region.locale,
      query: name,
      productFamilyNames: 'Games',
    });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Xbox search ${res.status}`);
    const data = await res.json();
    const products = (data.Results || []).flatMap((r) => r.Products || []);
    return products.find((p) => sameTitle(p.Title, name))?.ProductId || null;
  });
}

export function getXboxOffer({ name, xboxId }, region) {
  return cached(`xbox:offer:${xboxId || name.toLowerCase()}:${region.code}`, 3 * 3600, async () => {
    const id = xboxId || (await findProductId(name, region));
    if (!id) return null;

    const url = new URL(`${CATALOG}/products`);
    url.search = new URLSearchParams({ bigIds: id, market: region.code, languages: region.locale });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Xbox catalog ${res.status}`);
    const product = (await res.json())?.Products?.[0];
    if (!product) return null;

    // On garde les offres d'achat (pas les essais) dans la bonne monnaie, et la moins chère
    const prices = (product.DisplaySkuAvailabilities || [])
      .filter((s) => !s.Sku?.Properties?.IsTrial)
      .flatMap((s) => s.Availabilities || [])
      .filter((a) => a.Actions?.includes('Purchase'))
      .map((a) => a.OrderManagementData?.Price)
      .filter((p) => p && p.CurrencyCode === region.currency && Number.isFinite(p.ListPrice));
    if (!prices.length) return null;
    const best = prices.sort((a, b) => a.ListPrice - b.ListPrice)[0];
    const regular = Math.max(best.MSRP || 0, best.ListPrice);

    return {
      platform: 'xbox',
      store: 'Xbox Store',
      price: best.ListPrice,
      regular,
      cut: regular ? Math.round((1 - best.ListPrice / regular) * 100) : 0,
      url: `https://www.xbox.com/${region.locale}/games/store/x/${id}`,
    };
  });
}
