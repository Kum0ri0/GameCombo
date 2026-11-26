import jwt from 'jsonwebtoken';

export const COOKIE = 'gc_session';

export function signSession(user, res) {
  const tokenValue = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '30d' });
  res.cookie(COOKIE, tokenValue, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 3600 * 1000,
  });
}

/** Ajoute req.userId si une session valide est présente. */
export function readSession(req, _res, next) {
  const raw = req.cookies?.[COOKIE];
  if (raw) {
    try {
      req.userId = jwt.verify(raw, process.env.JWT_SECRET).sub;
    } catch {
      /* session expirée ou falsifiée : on l'ignore */
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.userId) return res.status(401).json({ error: 'Connecte-toi pour accéder à cette fonctionnalité.' });
  next();
}
