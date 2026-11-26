import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { query } from '../db/pool.js';
import { COOKIE, signSession, requireAuth } from '../middleware/auth.js';

const r = Router();
const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 20, message: { error: 'Trop de tentatives. Réessaie dans 15 minutes.' } });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (u) => ({ id: u.id, email: u.email, username: u.username, createdAt: u.created_at });

r.post('/register', limiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Adresse email invalide.' });
    if (username.length < 2 || username.length > 40) return res.status(400).json({ error: 'Le pseudo doit faire entre 2 et 40 caractères.' });
    if (password.length < 8) return res.status(400).json({ error: 'Le mot de passe doit faire au moins 8 caractères.' });

    const hash = await bcrypt.hash(password, 12);
    const { rows } = await query(
      'INSERT INTO users (email, username, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING RETURNING *',
      [email, username, hash],
    );
    if (!rows.length) return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' });

    signSession(rows[0], res);
    res.status(201).json({ user: publicUser(rows[0]) });
  } catch (e) {
    next(e);
  }
});

r.post('/login', limiter, async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
    const ok = rows[0] && (await bcrypt.compare(password, rows[0].password_hash));
    if (!ok) return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });

    signSession(rows[0], res);
    res.json({ user: publicUser(rows[0]) });
  } catch (e) {
    next(e);
  }
});

r.post('/logout', (_req, res) => {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

r.get('/me', async (req, res, next) => {
  try {
    if (!req.userId) return res.json({ user: null });
    const { rows } = await query('SELECT * FROM users WHERE id = $1', [req.userId]);
    res.json({ user: rows[0] ? publicUser(rows[0]) : null });
  } catch (e) {
    next(e);
  }
});

// Suppression du compte (RGPD) : wishlist et combos supprimés en cascade
r.delete('/me', requireAuth, async (req, res, next) => {
  try {
    await query('DELETE FROM users WHERE id = $1', [req.userId]);
    res.clearCookie(COOKIE);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default r;
