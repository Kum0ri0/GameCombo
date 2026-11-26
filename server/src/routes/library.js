/** Wishlist et combos sauvegardés (compte requis). */
import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

const r = Router();
r.use(requireAuth);

/** On ne stocke que les champs utiles de la carte, jamais un objet arbitraire du client. */
function cleanGame(g) {
  if (!g || typeof g !== 'object' || !/^(igdb|f2g)-\d+$/.test(String(g.uid))) return null;
  const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : null);
  const url = (v) => (typeof v === 'string' && /^https:\/\//.test(v) ? v.slice(0, 500) : null);
  return {
    uid: g.uid,
    source: g.source === 'f2g' ? 'f2g' : 'igdb',
    id: Number(g.id) || null,
    name: str(g.name, 200) || 'Sans titre',
    cover: url(g.cover),
    summary: str(g.summary, 2000) || '',
    rating: Number.isFinite(g.rating) ? Math.round(g.rating) : null,
    ratingCount: Number(g.ratingCount) || 0,
    pegi: [3, 7, 12, 16, 18].includes(g.pegi) ? g.pegi : null,
    platforms: Array.isArray(g.platforms) ? g.platforms.slice(0, 15).map((p) => String(p).slice(0, 40)) : [],
    genres: Array.isArray(g.genres) ? g.genres.slice(0, 10).map((p) => String(p).slice(0, 60)) : [],
    releaseDate: str(g.releaseDate, 10),
    stores: Array.isArray(g.stores)
      ? g.stores.slice(0, 8).map((s) => ({ name: str(s?.name, 60), url: url(s?.url) })).filter((s) => s.url)
      : [],
    isFree: !!g.isFree,
    families: Array.isArray(g.families)
      ? g.families.filter((f) => ['pc', 'playstation', 'xbox', 'switch'].includes(f))
      : [],
    steamAppId: Number.isInteger(g.steamAppId) ? g.steamAppId : null,
    xboxId: /^[0-9A-Z]{12}$/i.test(g.xboxId || '') ? g.xboxId : null,
    reason: str(g.reason, 280) || undefined,
  };
}

/* ─── Wishlist ─────────────────────────────────────────── */

r.get('/wishlist', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT game, created_at FROM wishlist_items WHERE user_id = $1 ORDER BY created_at DESC', [req.userId]);
    res.json({ games: rows.map((r) => ({ ...r.game, addedAt: r.created_at })) });
  } catch (e) {
    next(e);
  }
});

r.post('/wishlist', async (req, res, next) => {
  try {
    const game = cleanGame(req.body?.game);
    if (!game) return res.status(400).json({ error: 'Jeu invalide.' });
    await query(
      `INSERT INTO wishlist_items (user_id, game_uid, game) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, game_uid) DO UPDATE SET game = EXCLUDED.game`,
      [req.userId, game.uid, game],
    );
    res.status(201).json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// Fusionne la wishlist locale (visiteur) dans le compte à la connexion
r.post('/wishlist/merge', async (req, res, next) => {
  try {
    const games = (Array.isArray(req.body?.games) ? req.body.games : []).slice(0, 200).map(cleanGame).filter(Boolean);
    for (const g of games) {
      await query(
        'INSERT INTO wishlist_items (user_id, game_uid, game) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
        [req.userId, g.uid, g],
      );
    }
    res.json({ merged: games.length });
  } catch (e) {
    next(e);
  }
});

r.delete('/wishlist/:uid', async (req, res, next) => {
  try {
    await query('DELETE FROM wishlist_items WHERE user_id = $1 AND game_uid = $2', [req.userId, req.params.uid]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/* ─── Combos ───────────────────────────────────────────── */

r.get('/combos', async (req, res, next) => {
  try {
    const { rows } = await query('SELECT * FROM combos WHERE user_id = $1 ORDER BY created_at DESC', [req.userId]);
    res.json({
      combos: rows.map((c) => ({ id: c.id, title: c.title, prompt: c.prompt, origin: c.origin, games: c.games, createdAt: c.created_at })),
    });
  } catch (e) {
    next(e);
  }
});

r.post('/combos', async (req, res, next) => {
  try {
    const title = String(req.body?.title || '').trim().slice(0, 80);
    const games = (Array.isArray(req.body?.games) ? req.body.games : []).slice(0, 3).map(cleanGame).filter(Boolean);
    const origin = req.body?.origin === 'ai' ? 'ai' : 'custom';
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.slice(0, 600) : null;

    if (!title) return res.status(400).json({ error: 'Donne un nom à ton combo.' });
    if (games.length < 1) return res.status(400).json({ error: 'Ajoute au moins un jeu à ton combo.' });

    const { rows } = await query(
      'INSERT INTO combos (user_id, title, prompt, origin, games) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [req.userId, title, prompt, origin, JSON.stringify(games)],
    );
    res.status(201).json({ id: rows[0].id });
  } catch (e) {
    next(e);
  }
});

r.delete('/combos/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM combos WHERE id = $1 AND user_id = $2', [Number(req.params.id) || 0, req.userId]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default r;
