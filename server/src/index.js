import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ensureSchema } from './db/pool.js';
import { readSession } from './middleware/auth.js';
import catalog from './routes/catalog.js';
import combo from './routes/combo.js';
import auth from './routes/auth.js';
import library from './routes/library.js';

if (!process.env.JWT_SECRET) {
  console.error('✖ JWT_SECRET manquant : copie server/.env.example vers server/.env et remplis-le.');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https://images.igdb.com', 'https://www.freetogame.com', 'https://www.cheapshark.com'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'", 'data:'],
        scriptSrc: ["'self'"],
      },
    },
  }),
);
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());
app.use(readSession);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/catalog', catalog);
app.use('/api/combo', combo);
app.use('/api/auth', auth);
app.use('/api/me', library);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Route API inconnue.' }));

// En production, le serveur sert aussi le front Vue compilé (client/dist)
const dist = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '7d', index: false }));
  app.get('*', (_req, res) => res.sendFile(`${dist}/index.html`));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  // fetch() lève « fetch failed » quand une API externe est injoignable
  if (err.message === 'fetch failed' || /^(FreeToGame|CheapShark) \d+/.test(err.message)) {
    err.status = 502;
    err.message = 'Un service de jeux (IGDB, FreeToGame ou CheapShark) ne répond pas. Réessaie dans un instant.';
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Erreur interne du serveur.' : err.message });
});

const port = Number(process.env.PORT) || 3000;
try {
  await ensureSchema();
} catch (err) {
  console.error('✖ PostgreSQL injoignable :', err.message, '\n  Vérifie DATABASE_URL dans server/.env');
  process.exit(1);
}
app.listen(port, () => console.log(`✔ GameCombo API sur http://localhost:${port}`));
