import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { analyzeRequest, pickCombo } from '../services/gemini.js';
import { analyzeLocally } from '../services/fallback.js';
import { findCandidates, findByTitles } from '../services/igdb.js';
import { getFreeGames } from '../services/freetogame.js';
import { embedRequest } from '../services/embeddings.js';
import { IGDB_PLATFORMS } from '../services/categories.js';
import {
  applyConstraints, scoreCandidates, shortlist, completeTrio, respectsDiversity,
  explain, describeConstraints, rulesForDisplay,
} from '../services/rules.js';

const r = Router();

// Chaque combo coûte jusqu'à 2 appels Gemini + ~10 appels IGDB : on limite par IP.
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 6,
  message: { error: 'Trop de combos d’un coup. Attends une minute avant de relancer.' },
});

/** Cherche des candidats IGDB en assouplissant les filtres si la recherche est trop stricte. */
async function igdbCandidates(criteria) {
  const attempts = [
    criteria,
    { ...criteria, minYear: null },
    { ...criteria, themes: [], minYear: null },
    { ...criteria, genres: [], minYear: null },
    { ...criteria, genres: [], themes: [], minYear: null },
  ];
  for (const c of attempts) {
    // Les critères obligatoires (règle 1) ne sont jamais assouplis, seulement les préférences
    const hasFilter = [c.genres, c.themes, c.platforms, c.requiredGenres, c.requiredThemes, c.requiredModes]
      .some((l) => l?.length);
    if (!hasFilter) continue;
    const list = await findCandidates(c, 30);
    if (list.length >= 6) return list;
  }
  return [];
}

/** GET /api/combo/rules : les règles qui dirigent les combos (affichées sur la page). */
r.get('/rules', (_req, res) => res.json(rulesForDisplay()));

/**
 * POST /api/combo  { prompt: "un jeu d'horreur coop dans l'espace" }
 * 1. Gemini analyse la demande (ou, s'il est indisponible, l'analyse par mots-clés)
 * 2. IGDB / FreeToGame renvoient des candidats réels
 * 3. RÈGLE 1  Respect des contraintes : on écarte tout jeu qui rate un critère obligatoire
 * 4. RÈGLE 2  Pertinence : embeddings demande ↔ jeux, + règles secondaires → score
 * 5. RÈGLE 3  Diversité : Gemini choisit 3 jeux dans la présélection, le serveur vérifie
 *    qu'ils sont assez différents et complète si besoin
 * Les prix sont ensuite chargés par chaque carte, dans la devise choisie par l'utilisateur.
 */
r.post('/', limiter, async (req, res, next) => {
  try {
    const prompt = String(req.body?.prompt || '').trim();
    if (prompt.length < 5) return res.status(400).json({ error: 'Décris un peu plus ce que tu cherches (au moins 5 caractères).' });
    if (prompt.length > 600) return res.status(400).json({ error: 'Ta description dépasse 600 caractères.' });

    let aiFallback = false;
    let criteria;
    try {
      criteria = await analyzeRequest(prompt);
    } catch (e) {
      if (e.message?.includes('non configuré')) throw e;
      console.warn('[combo] Gemini indisponible, analyse par mots-clés :', e.cause?.message || e.message);
      criteria = analyzeLocally(prompt);
      aiFallback = true;
    }
    criteria.platformNames = criteria.platforms.map((id) => IGDB_PLATFORMS[id]);
    const constraints = describeConstraints(criteria);

    const pools = await Promise.allSettled([
      criteria.freeOnly ? [] : findByTitles(criteria.suggestedTitles),
      criteria.freeOnly ? [] : igdbCandidates(criteria),
      criteria.freeOnly || criteria.f2gTags.length
        ? getFreeGames({ tags: criteria.f2gTags, limit: criteria.freeOnly ? 30 : 8 })
        : [],
    ]);
    pools.filter((p) => p.status === 'rejected').forEach((p) => console.warn('[combo] source en erreur :', p.reason?.message));

    const seen = new Set();
    const found = pools
      .flatMap((p) => (p.status === 'fulfilled' ? p.value : []))
      .filter((g) => g && !seen.has(g.uid) && seen.add(g.uid))
      .slice(0, 60);

    // ── Règle 1 : respect des contraintes ──
    const candidates = applyConstraints(found, criteria);
    if (!candidates.length) {
      return res.status(404).json({
        error: aiFallback
          ? 'L’IA est surchargée et nos filtres n’ont rien trouvé avec ces mots. Réessaie dans une minute, ou précise un genre (RPG, course, horreur…).'
          : `Aucun jeu ne respecte toutes tes contraintes${constraints.length ? ` (${constraints.join(', ')})` : ''}. Retire-en une ou essaie d’autres mots.`,
      });
    }

    // ── Règle 2 (+ secondaires) : pertinence par embeddings ──
    const emb = await embedRequest(prompt, candidates);
    const ranked = scoreCandidates(candidates, criteria, emb);

    // ── Règle 3 : diversité. Gemini choisit dans la présélection, le serveur vérifie ──
    const byUid = new Map(ranked.map((g) => [g.uid, g]));
    let trio = [];
    const reasons = new Map();
    if (!aiFallback) {
      try {
        const picks = await pickCombo(prompt, shortlist(ranked), criteria);
        for (const p of picks) {
          const g = byUid.get(p.uid);
          if (g && respectsDiversity(g, trio, emb)) {
            trio.push(g);
            reasons.set(g.uid, p.reason);
          }
        }
      } catch (e) {
        console.warn('[combo] Choix IA indisponible, choix par les règles :', e.cause?.message || e.message);
        aiFallback = true;
      }
    }
    trio = completeTrio(ranked, trio, emb);

    const games = trio.map(({ breakdown, score, similarity, ...g }) => ({
      ...g,
      reason: reasons.get(g.uid) || explain({ ...g, breakdown, similarity }),
      match: {
        score: Math.round(score * 100),
        pertinence: Math.round(Math.max(0, similarity) * 100),
        rules: Object.fromEntries(Object.entries(breakdown).map(([k, v]) => [k, Math.round(v * 100)])),
      },
    }));

    res.json({
      title: criteria.comboTitle,
      prompt,
      games,
      aiFallback,
      partial: games.length < 3,
      constraints,
      embeddings: emb.source,
      rules: rulesForDisplay(),
    });
  } catch (e) {
    next(e);
  }
});

export default r;
