/**
 * Petit cache mémoire avec durée de vie, pour ménager les quotas des API.
 * IGDB : 4 requêtes/s max. CheapShark : limite de débit non documentée (429 si abus).
 */
const store = new Map();
const MAX_ENTRIES = 2000;

export async function cached(key, ttlSeconds, producer) {
  const hit = store.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;

  const value = await producer();
  if (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value);
  store.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
  return value;
}

/** Exécute des tâches async avec une concurrence limitée. */
export async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      try {
        results[idx] = await fn(items[idx], idx);
      } catch {
        results[idx] = null;
      }
    }
  });
  await Promise.all(workers);
  return results;
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
