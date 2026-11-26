/** Appels à l'API Node. Le cookie de session est envoyé automatiquement (même origine). */
async function request(method, path, body) {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* réponse vide */
  }
  if (!res.ok) {
    const err = new Error(data?.error || `Le serveur ne répond pas (erreur ${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b ?? {}),
  del: (p) => request('DELETE', p),
};

/*
 * Prix d'un jeu dans une région (toutes plateformes).
 * Une seule requête par jeu et par région, même si la carte apparaît plusieurs fois.
 * En cas d'échec, on n'enregistre pas l'erreur : un nouvel affichage réessaiera.
 */
const priceCache = new Map();
export function fetchPrices(game, region) {
  const key = `${game.uid}:${region}`;
  if (!priceCache.has(key)) {
    const { name, steamAppId, xboxId, families, platforms, stores } = game;
    const p = api
      .post('/catalog/prices', { region, game: { name, steamAppId, xboxId, families, platforms, stores } })
      .catch(() => {
        priceCache.delete(key);
        return null;
      });
    priceCache.set(key, p);
  }
  return priceCache.get(key);
}
