/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  LES RÈGLES DE GAMECOMBO                                         ║
 * ║  Tout combo passe par ces règles, dans cet ordre.                ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 *  3 RÈGLES PRINCIPALES (elles dirigent le résultat)
 *   1. Respect des contraintes : ce que l'utilisateur exige est OBLIGATOIRE (filtre éliminatoire).
 *   2. Pertinence             : proximité de sens demande ↔ jeu, par embeddings (60 % du score).
 *   3. Diversité du trio       : jamais 2 jeux de la même série, 3 expériences différentes.
 *
 *  RÈGLES SECONDAIRES (bonus qui départagent, 40 % du score au total)
 *   genre, thème / ambiance, type de jeu (solo, coop, multi), note, popularité, récence.
 *
 * Pour changer le comportement du site, c'est ce fichier qu'on modifie : les poids
 * (WEIGHT) et les seuils sont regroupés ici.
 */
import { cosine } from './embeddings.js';
import { failedConstraints } from './igdb.js';
import { IGDB_GENRES, IGDB_THEMES, IGDB_MODES } from './categories.js';

/* ─── Réglages ──────────────────────────────────────────── */

const RELEVANCE_WEIGHT = 0.6; // règle 2
const DIVERSITY_PENALTY = 0.35; // règle 3 : pénalité × ressemblance avec un jeu déjà choisi
const TOO_SIMILAR = 0.93; // règle 3 : au-delà, deux jeux sont considérés comme « le même »
const SHORTLIST = 12; // nombre de jeux présentés à Gemini pour le choix final

/* ─── Définition des règles (aussi envoyée au front pour affichage) ─── */

export const MAIN_RULES = [
  {
    id: 'contraintes',
    rank: 1,
    name: 'Respect des contraintes',
    description:
      'Tout ce que tu exiges clairement (genre, thème, type de jeu, plateforme, gratuit, récent) est obligatoire : un jeu qui en rate un seul est écarté.',
  },
  {
    id: 'pertinence',
    rank: 2,
    name: 'Pertinence',
    description:
      'Chaque jeu est classé selon la proximité de sens entre ta demande et sa description (embeddings). C’est 60 % de la note finale.',
  },
  {
    id: 'diversite',
    rank: 3,
    name: 'Diversité du trio',
    description:
      'Jamais deux jeux de la même série, et trois expériences différentes : un jeu trop proche d’un jeu déjà choisi passe son tour.',
  },
];

const clamp = (x) => Math.max(0, Math.min(1, x));
const overlap = (have = [], wanted = []) => (wanted.length ? wanted.filter((id) => have.includes(id)).length / wanted.length : null);

/**
 * Règles secondaires. Chaque `score(game, criteria)` renvoie :
 *  - un nombre entre 0 et 1,
 *  - ou null si la règle ne s'applique pas à cette demande (son poids est alors redistribué).
 */
export const SECONDARY_RULES = [
  {
    id: 'genre',
    name: 'Genre',
    weight: 0.1,
    description: 'Bonus si le jeu a les genres qui vont avec ta demande (RPG, plateforme, course…).',
    score: (g, c) => overlap(g.genreIds, c.genres),
  },
  {
    id: 'theme',
    name: 'Thème / ambiance',
    weight: 0.08,
    description: 'Bonus si le jeu a les thèmes demandés (science-fiction, fantasy, horreur…).',
    score: (g, c) => overlap(g.themeIds, c.themes),
  },
  {
    id: 'type',
    name: 'Type de jeu',
    weight: 0.08,
    description: 'Bonus si le jeu se joue comme tu le souhaites : solo, coopération, multijoueur, écran partagé.',
    score: (g, c) => (g.source === 'igdb' ? overlap(g.modeIds, c.modes) : null),
  },
  {
    id: 'note',
    name: 'Note',
    weight: 0.08,
    description: 'Les jeux bien notés par la presse et les joueurs passent devant.',
    score: (g) => (g.rating != null ? clamp((g.rating - 50) / 45) : 0.4),
  },
  {
    id: 'popularite',
    name: 'Popularité',
    weight: 0.03,
    description: 'À égalité, un jeu reconnu (beaucoup d’avis) est préféré à un inconnu.',
    score: (g) => clamp(Math.log10((g.ratingCount || 0) + 1) / 3),
  },
  {
    id: 'recence',
    name: 'Récence',
    weight: 0.03,
    description: 'Si tu demandes des jeux récents, les plus récents gagnent un bonus.',
    score: (g, c) => {
      if (!c.minYear) return null;
      const y = Number(g.releaseDate?.slice(0, 4));
      return y ? clamp((y - c.minYear + 1) / 4) : 0;
    },
  },
];

/** Version sans fonctions, pour l'API / le front. */
export const rulesForDisplay = () => ({
  main: MAIN_RULES,
  secondary: SECONDARY_RULES.map(({ id, name, weight, description }) => ({ id, name, weight, description })),
});

/** Résumé lisible des contraintes de la demande (règle 1), ex. ["Genre : Indie", "Type : Co-operative"]. */
export function describeConstraints(c) {
  const out = [];
  if (c.requiredGenres?.length) out.push(`Genre : ${c.requiredGenres.map((id) => IGDB_GENRES[id]).join(' + ')}`);
  if (c.requiredThemes?.length) out.push(`Thème : ${c.requiredThemes.map((id) => IGDB_THEMES[id]).join(' + ')}`);
  if (c.requiredModes?.length) out.push(`Type : ${c.requiredModes.map((id) => IGDB_MODES[id]).join(' ou ')}`);
  if (c.platformNames?.length) out.push(`Plateforme : ${c.platformNames.join(' ou ')}`);
  if (c.freeOnly) out.push('Gratuit');
  if (c.minYear) out.push(`Sorti depuis ${c.minYear}`);
  return out;
}

/* ─── Règle 1 : contraintes ─────────────────────────────── */

export function applyConstraints(candidates, criteria) {
  return candidates.filter((g) => failedConstraints(g, criteria).length === 0);
}

/* ─── Règles 2 + secondaires : score ─────────────────────── */

/**
 * Note chaque jeu. La pertinence brute (cosinus) est remise sur 0–1 au sein des candidats,
 * pour que ses 60 % pèsent vraiment face aux bonus secondaires.
 */
export function scoreCandidates(games, criteria, emb) {
  const raw = games.map((g) => cosine(emb.query, emb.byUid.get(g.uid)));
  const min = Math.min(...raw);
  const max = Math.max(...raw);
  const span = max - min || 1;

  return games
    .map((g, i) => {
      const breakdown = { pertinence: (raw[i] - min) / span };
      let total = RELEVANCE_WEIGHT * breakdown.pertinence;
      // Les règles qui ne s'appliquent pas rendent leur poids à la pertinence
      let unused = 0;
      for (const rule of SECONDARY_RULES) {
        const s = rule.score(g, criteria);
        if (s == null) {
          unused += rule.weight;
          continue;
        }
        breakdown[rule.id] = s;
        total += rule.weight * s;
      }
      total += unused * breakdown.pertinence;
      return { ...g, score: total, similarity: raw[i], breakdown };
    })
    .sort((a, b) => b.score - a.score);
}

/* ─── Règle 3 : diversité ───────────────────────────────── */

// « Dead Space 2 », « Dead Space: Remake » → « dead space »
const baseName = (name = '') =>
  name.toLowerCase().split(/[:–—-]/)[0].replace(/\b(\d+|ii|iii|iv|v|vi|remake|remastered|definitive|edition)\b/g, '').replace(/\s+/g, ' ').trim();

function sameSeries(a, b) {
  if (a.seriesIds?.some((id) => b.seriesIds?.includes(id))) return true;
  return baseName(a.name) && baseName(a.name) === baseName(b.name);
}

/** Ressemblance entre deux jeux (0–1) : leurs embeddings, ou 1 s'ils sont de la même série. */
function likeness(a, b, emb) {
  if (sameSeries(a, b)) return 1;
  return cosine(emb.byUid.get(a.uid), emb.byUid.get(b.uid));
}

/** Un jeu peut-il rejoindre ce trio sans enfreindre la règle 3 ? */
export function respectsDiversity(game, chosen, emb) {
  return chosen.every((c) => c.uid !== game.uid && likeness(game, c, emb) < TOO_SIMILAR);
}

/**
 * Complète un trio en appliquant la règle 3 (méthode MMR) :
 * à chaque tour, on prend le jeu qui maximise « score − pénalité × ressemblance au trio ».
 */
export function completeTrio(ranked, chosen, emb, size = 3) {
  const trio = [...chosen];
  while (trio.length < size) {
    let best = null;
    let bestValue = -Infinity;
    for (const g of ranked) {
      if (!respectsDiversity(g, trio, emb)) continue;
      const maxLike = trio.length ? Math.max(...trio.map((c) => likeness(g, c, emb))) : 0;
      const value = g.score - DIVERSITY_PENALTY * maxLike;
      if (value > bestValue) {
        bestValue = value;
        best = g;
      }
    }
    if (!best) break; // plus aucun candidat assez différent
    trio.push(best);
  }
  return trio;
}

export const shortlist = (ranked) => ranked.slice(0, SHORTLIST);

/* ─── Explication quand l'IA n'écrit pas la raison ─────────── */

export function explain(game) {
  const b = game.breakdown;
  const parts = [`Proche de ta demande à ${Math.round(clamp(game.similarity) * 100)} %`];
  if (b.type >= 0.99 && game.modes?.length) parts.push(game.modes.slice(0, 2).join(' / ').toLowerCase());
  if (b.genre >= 0.5 || b.theme >= 0.5) parts.push(game.genres.slice(0, 3).join(', '));
  if (game.rating >= 80) parts.push(`très bien noté (${game.rating}/100)`);
  return `${parts.join(' · ')}.`;
}
