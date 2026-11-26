/**
 * Embeddings : transforme un texte en vecteur qui représente son SENS.
 * Deux textes proches en sens → vecteurs proches (similarité cosinus proche de 1),
 * même sans mot commun : « flipper dans un vaisseau » ≈ « survival horror sci-fi ».
 *
 * Source principale : Gemini (gemini-embedding-001, multilingue : la demande en français
 * se compare aux descriptions IGDB en anglais).
 * Plan B si Gemini est indisponible : vecteurs « sacs de mots » locaux, moins fins mais gratuits.
 */
import { cached } from './cache.js';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const DIMENSIONS = 768; // assez précis, 4× plus léger que la taille maximale
const BATCH = 100; // limite de l'API par requête

const model = () => process.env.GEMINI_EMBED_MODEL || 'gemini-embedding-001';

/* ─── Outils vectoriels ─────────────────────────────────── */

export function cosine(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** Texte qui décrit un jeu pour l'embedding : nom, genres/thèmes, modes, résumé. */
export function gameText(g) {
  return [
    g.name,
    g.genres?.length ? `Genres: ${g.genres.join(', ')}` : '',
    g.modes?.length ? `Modes: ${g.modes.join(', ')}` : '',
    g.isFree ? 'Free to play' : '',
    (g.summary || '').slice(0, 600),
  ].filter(Boolean).join('. ');
}

/* ─── Gemini ────────────────────────────────────────────── */

async function geminiBatch(texts, taskType) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY manquante');
  const m = model();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(`${ENDPOINT}/${m}:batchEmbedContents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        requests: texts.map((text) => ({
          model: `models/${m}`,
          content: { parts: [{ text }] },
          taskType,
          outputDimensionality: DIMENSIONS,
        })),
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`Embeddings Gemini ${res.status}`);
    const data = await res.json();
    return data.embeddings.map((e) => e.values);
  } finally {
    clearTimeout(timer);
  }
}

/* ─── Plan B local : sac de mots haché ───────────────────── */

// Quelques équivalences FR → EN pour que la demande française rencontre les résumés anglais
const FR_EN = {
  horreur: 'horror', peur: 'horror', espace: 'space', spatial: 'space', vaisseau: 'ship',
  survie: 'survival', monde: 'world', ouvert: 'open', histoire: 'story', course: 'racing',
  voiture: 'car', tir: 'shooter', strategie: 'strategy', ferme: 'farm', village: 'village',
  calme: 'relaxing', relaxant: 'relaxing', cosy: 'cozy', mignon: 'cute', enquete: 'mystery',
  coop: 'cooperative', cooperatif: 'cooperative', amis: 'friends', potes: 'friends',
  combat: 'combat', magie: 'magic', dragon: 'dragon', guerre: 'war', zombie: 'zombie',
  exploration: 'exploration', explorer: 'explore', court: 'short', difficile: 'difficult',
  plateforme: 'platformer', enigme: 'puzzle', reflexion: 'puzzle', foot: 'football',
};

function localVector(text) {
  const v = new Float32Array(512);
  const words = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/);
  for (let w of words) {
    if (w.length < 3) continue;
    w = FR_EN[w] || w;
    const stem = w.slice(0, 6); // « exploring » ≈ « exploration »
    let h = 0;
    for (const c of stem) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    v[h % 512] += 1;
  }
  return Array.from(v);
}

/* ─── API publique ──────────────────────────────────────── */

/**
 * Calcule les embeddings de la demande et des jeux.
 * Les vecteurs des jeux sont mis en cache 24 h (un jeu ne change pas de description).
 * Renvoie { query, byUid: Map, source: 'gemini' | 'local' }.
 */
export async function embedRequest(prompt, games) {
  try {
    const query = await cached(`emb:q:${model()}:${prompt}`, 3600, async () =>
      (await geminiBatch([prompt], 'RETRIEVAL_QUERY'))[0]);

    const byUid = new Map();
    const missing = [];
    for (const g of games) {
      const hit = readVector(g.uid);
      if (hit) byUid.set(g.uid, hit);
      else missing.push(g);
    }
    for (let i = 0; i < missing.length; i += BATCH) {
      const chunk = missing.slice(i, i + BATCH);
      const out = await geminiBatch(chunk.map(gameText), 'RETRIEVAL_DOCUMENT');
      chunk.forEach((g, j) => {
        byUid.set(g.uid, out[j]);
        writeVector(g.uid, out[j]);
      });
    }
    return { query, byUid, source: 'gemini' };
  } catch (e) {
    console.warn('[embeddings] Gemini indisponible, vecteurs locaux :', e.message);
    return {
      query: localVector(prompt),
      byUid: new Map(games.map((g) => [g.uid, localVector(gameText(g))])),
      source: 'local',
    };
  }
}

// Cache dédié aux vecteurs des jeux (24 h) : une description de jeu ne change pas
const vectors = new Map();
const vecKey = (uid) => `${model()}:${uid}`;
function readVector(uid) {
  const hit = vectors.get(vecKey(uid));
  return hit && hit.expires > Date.now() ? hit.v : null;
}
function writeVector(uid, v) {
  if (vectors.size >= 5000) vectors.delete(vectors.keys().next().value);
  vectors.set(vecKey(uid), { v, expires: Date.now() + 24 * 3600 * 1000 });
}
