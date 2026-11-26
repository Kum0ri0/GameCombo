import { Router } from 'express';
import { CATEGORIES, findCategory } from '../services/categories.js';
import { getTrending, getRecent, getByCategory, searchGames } from '../services/igdb.js';
import { getFreeGames } from '../services/freetogame.js';
import { getGamePrices } from '../services/prices.js';
import { REGIONS, DEFAULT_REGION } from '../services/regions.js';

const r = Router();
const PAGE = 24;

// Accueil : tendances (IGDB PopScore), sorties récentes (IGDB), gratuits (FreeToGame)
r.get('/home', async (_req, res, next) => {
  try {
    const [trending, recent, free] = await Promise.allSettled([getTrending(12), getRecent(12), getFreeGames({ limit: 8 })]);
    const val = (p) => (p.status === 'fulfilled' ? p.value : []);
    const errors = [trending, recent, free].filter((p) => p.status === 'rejected').map((p) => p.reason.message);
    res.json({
      trending: val(trending),
      recent: val(recent),
      free: val(free),
      categories: CATEGORIES.map(({ slug, label }) => ({ slug, label })),
      errors,
    });
  } catch (e) {
    next(e);
  }
});

r.get('/categories', (_req, res) => {
  res.json(CATEGORIES.map(({ slug, label }) => ({ slug, label })));
});

r.get('/category/:slug', async (req, res, next) => {
  try {
    const cat = findCategory(req.params.slug);
    if (!cat) return res.status(404).json({ error: 'Catégorie inconnue.' });
    const page = Math.max(1, Math.min(20, Number(req.query.page) || 1));
    const offset = (page - 1) * PAGE;
    const games = cat.f2g
      ? await getFreeGames({ limit: PAGE, offset })
      : await getByCategory(cat.igdb, { limit: PAGE, offset });
    res.json({ category: { slug: cat.slug, label: cat.label }, page, games, hasMore: games.length === PAGE });
  } catch (e) {
    next(e);
  }
});

r.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').slice(0, 80).trim();
    if (q.length < 2) return res.json({ q, games: [] });
    res.json({ q, games: await searchGames(q, 24) });
  } catch (e) {
    next(e);
  }
});

// Régions / devises proposées dans le sélecteur
r.get('/regions', (_req, res) => {
  res.json({
    default: DEFAULT_REGION,
    regions: Object.entries(REGIONS).map(([code, x]) => ({ code, label: x.label, currency: x.currency })),
  });
});

// Prix d'un jeu dans une région, toutes plateformes (appelé par chaque carte à l'affichage)
r.post('/prices', async (req, res) => {
  const game = req.body?.game;
  if (!game?.name) return res.status(400).json({ error: 'Jeu manquant.' });
  try {
    res.json(await getGamePrices(game, req.body.region));
  } catch (e) {
    console.warn('[prix]', e.message);
    res.json({ offers: [], lowest: null, status: { all: 'error' } });
  }
});

export default r;
