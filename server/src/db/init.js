import { ensureSchema, pool } from './pool.js';

try {
  await ensureSchema();
  console.log('✔ Schéma PostgreSQL prêt');
} catch (err) {
  console.error('✖ Impossible de créer le schéma :', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
