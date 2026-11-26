/**
 * Plan B quand Gemini est indisponible : on devine les genres/thèmes à partir de mots-clés.
 * Moins fin que l'IA, mais le combo s'affiche quand même au lieu d'une erreur.
 */

// [mots-clés (sans accents), { genres, themes, platforms, f2g, freeOnly }]
const RULES = [
  [['horreur', 'horror', 'flipp', 'peur', 'effrayant', 'zombie'], { themes: [19], f2g: 'horror' }],
  [['survie', 'survival', 'survivre'], { themes: [21], f2g: 'survival' }],
  [['rpg', 'jeu de role', 'role-playing'], { genres: [12], f2g: 'action-rpg' }],
  [['fps', 'tir', 'shooter', 'flingu', 'tps'], { genres: [5], f2g: 'shooter' }],
  [['strategie', 'strategy', 'gestion', 'rts', '4x'], { genres: [15], f2g: 'strategy' }],
  [['tour par tour', 'turn-based', 'tactique'], { genres: [16, 24], f2g: 'turn-based' }],
  [['course', 'voiture', 'racing', 'rallye', 'karting'], { genres: [10], f2g: 'racing' }],
  [['sport', 'foot', 'basket', 'tennis', 'golf'], { genres: [14], f2g: 'sports' }],
  [['combat', 'baston', 'fighting'], { genres: [4], f2g: 'fighting' }],
  [['plateforme', 'platformer', 'sauter'], { genres: [8], f2g: 'side-scroller' }],
  [['puzzle', 'reflexion', 'enigme', 'casse-tete'], { genres: [9] }],
  [['simulation', 'simulateur', 'ferme', 'cosy', 'cozy', 'relax', 'detente', 'village', 'cultiv'], { genres: [13], f2g: 'sandbox' }],
  [['aventure', 'adventure', 'exploration', 'explorer'], { genres: [31], f2g: 'open-world' }],
  [['inde', 'indie', 'pixel'], { genres: [32], f2g: 'pixel' }],
  [['moba'], { genres: [36], f2g: 'moba' }],
  [['carte', 'card', 'deckbuild'], { genres: [35], f2g: 'card' }],
  [['visual novel', 'roman visuel'], { genres: [34] }],
  [['hack', 'beat', 'slash'], { genres: [25], f2g: 'action' }],
  [['espace', 'space', 'science-fiction', 'science fiction', 'sci-fi', 'futur', 'robot', 'cyberpunk'], { themes: [18], f2g: 'sci-fi' }],
  [['fantasy', 'fantastique', 'magie', 'dragon', 'medieval', 'chevalier'], { themes: [17], f2g: 'fantasy' }],
  [['monde ouvert', 'open world', 'open-world'], { themes: [38], f2g: 'open-world' }],
  [['bac a sable', 'sandbox', 'construire', 'construction', 'craft'], { themes: [33], f2g: 'sandbox' }],
  [['guerre', 'militaire', 'war'], { themes: [39], f2g: 'military' }],
  [['histoire vraie', 'historique', 'antiquite'], { themes: [22] }],
  [['infiltration', 'stealth', 'discret'], { themes: [23] }],
  [['drole', 'humour', 'comedie', 'fun'], { themes: [27] }],
  [['enquete', 'mystere', 'detective'], { themes: [43] }],
  [['thriller', 'suspense'], { themes: [20] }],
  [['romance', 'amour'], { themes: [44] }],
  [['enfant', 'famille', 'kids'], { themes: [35] }],
  [['soiree', 'party', 'entre potes', 'entre amis'], { themes: [40] }],
  [['gratuit', 'free to play', 'free-to-play', 'f2p'], { freeOnly: true }],
  // Type de jeu (modes IGDB) : 1 solo, 2 multi, 3 coop, 4 écran partagé
  [['coop', 'cooperati', 'co-op', 'a deux', 'en equipe'], { modes: [3] }],
  [['multi', 'en ligne', 'online', 'pvp'], { modes: [2] }],
  [['ecran partage', 'split screen', 'canape'], { modes: [4] }],
  [['solo', 'seul'], { modes: [1] }],
  [['ps5'], { platforms: [167] }],
  [['ps4'], { platforms: [48] }],
  [['xbox'], { platforms: [169, 49] }],
  [['switch'], { platforms: [130, 508] }],
  [['pc', 'steam'], { platforms: [6] }],
];

// Minuscules, sans accents, ponctuation → espaces (« l’horreur » → « l horreur »)
const strip = (s) =>
  ` ${s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ')} `;

// Un mot-clé doit commencer un mot : « tir » trouve « tirer » mais pas « partir »
const hasWord = (text, w) => text.includes(` ${w.replace(/[^a-z0-9]+/g, ' ').trim()}`);

export function analyzeLocally(prompt) {
  const text = strip(prompt);
  const out = { genres: new Set(), themes: new Set(), platforms: new Set(), modes: new Set(), f2g: new Set(), freeOnly: false };
  for (const [words, r] of RULES) {
    if (!words.some((w) => hasWord(text, w))) continue;
    r.genres?.forEach((g) => out.genres.add(g));
    r.themes?.forEach((t) => out.themes.add(t));
    r.platforms?.forEach((p) => out.platforms.add(p));
    r.modes?.forEach((m) => out.modes.add(m));
    if (r.f2g) out.f2g.add(r.f2g);
    if (r.freeOnly) out.freeOnly = true;
  }
  const words = prompt.trim().split(/\s+/).slice(0, 5).join(' ');
  const genres = [...out.genres];
  const themes = [...out.themes];
  return {
    // Les mots trouvés sont des critères explicites : le premier genre et le premier thème sont exigés.
    // « Indé » (32) est toujours exigé quand il est demandé.
    requiredGenres: [...new Set([...(genres.includes(32) ? [32] : []), ...genres.slice(0, 1)])].slice(0, 2),
    requiredThemes: themes.slice(0, 1),
    genres: genres.slice(1, 3).filter((g) => g !== 32),
    themes: themes.slice(1, 3),
    // Un type de jeu cité (« coop », « solo »…) est un critère explicite → obligatoire
    requiredModes: [...out.modes].slice(0, 2),
    modes: [],
    platforms: [...out.platforms],
    minYear: / (recent|nouveau|nouveaute)/.test(text) ? new Date().getFullYear() - 3 : null,
    freeOnly: out.freeOnly,
    f2gTags: [...out.f2g].slice(0, 1),
    suggestedTitles: [],
    comboTitle: `Combo : ${words}`.slice(0, 40),
  };
}
