/**
 * Diagnostic : vérifie chaque API une par une et affiche ce qu'elle renvoie.
 *   npm run check -- "Hollow Knight" FR
 * Utile pour savoir quelle source pose problème (clé, quota, service changé…).
 */
import { searchGames } from '../services/igdb.js';
import { getRegion } from '../services/regions.js';
import { getPcOffers, itadConfigured } from '../services/itad.js';
import { getSwitchOffer } from '../services/nintendo.js';
import { getXboxOffer } from '../services/xbox.js';
import { getGamePrices } from '../services/prices.js';
import { analyzeRequest } from '../services/gemini.js';

const [, , title = 'Hollow Knight', regionCode = 'FR'] = process.argv;
const region = getRegion(regionCode);
const ok = (m) => console.log(`  ✔ ${m}`);
const ko = (m) => console.log(`  ✖ ${m}`);

async function step(label, fn) {
  console.log(`\n${label}`);
  try {
    await fn();
  } catch (e) {
    ko(e.cause?.message || e.message);
  }
}

console.log(`Diagnostic GameCombo : « ${title} », région ${region.code} (${region.currency})`);

let game = { name: title, families: ['pc', 'switch', 'xbox', 'playstation'] };

await step('1. IGDB (fiche du jeu)', async () => {
  const found = (await searchGames(title, 5)).sort((a, b) => b.ratingCount - a.ratingCount)[0];
  if (!found) return ko('aucun jeu trouvé');
  game = found;
  ok(`${found.name} : note ${found.rating ?? '—'}, PEGI ${found.pegi ?? '—'}, plateformes ${found.platforms.join(', ')}`);
  ok(`familles ${found.families.join(', ') || '—'} · appid Steam ${found.steamAppId ?? '—'} · id Xbox ${found.xboxId ?? '—'}`);
});

await step('2. IsThereAnyDeal (PC)', async () => {
  if (!itadConfigured()) return ko('ITAD_API_KEY absente de server/.env');
  const offers = await getPcOffers(game, region);
  if (!offers.length) return ko('jeu introuvable ou aucune offre dans cette région');
  offers.slice(0, 5).forEach((o) => ok(`${o.store} : ${o.price} ${region.currency}${o.cut ? ` (-${o.cut} %)` : ''}`));
});

await step('3. Nintendo eShop (Switch)', async () => {
  if (!region.nintendoLang) return ko(`pas d'eShop Europe pour ${region.code} (normal)`);
  const o = await getSwitchOffer(game.name, region);
  o ? ok(`${o.price} ${region.currency} → ${o.url}`) : ko('jeu non trouvé sur l’eShop (ou pas sur Switch)');
});

await step('4. Xbox Store', async () => {
  const o = await getXboxOffer(game, region);
  o ? ok(`${o.price} ${region.currency} → ${o.url}`) : ko('jeu non trouvé sur le Xbox Store (ou pas sur Xbox)');
});

await step('5. Synthèse affichée sur la carte', async () => {
  const p = await getGamePrices(game, region.code);
  ok(`statut : ${JSON.stringify(p.status)}`);
  ok(`prix le plus bas : ${p.lowest ? `${p.lowest.price} ${p.currency} sur ${p.lowest.store}` : 'aucun'}`);
});

await step('6. Gemini (IA)', async () => {
  const c = await analyzeRequest('un jeu de survie calme dans la nature');
  ok(`réponse reçue : genres ${c.genres.join(',') || '—'}, thèmes ${c.themes.join(',') || '—'}, titre « ${c.comboTitle} »`);
});

console.log('');
process.exit(0);
