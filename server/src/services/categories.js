/**
 * Catégories du catalogue. Chaque catégorie pointe soit vers un genre/thème IGDB,
 * soit vers FreeToGame (jeux gratuits).
 * Identifiants IGDB : https://api-docs.igdb.com/#genre et #theme
 */
export const CATEGORIES = [
  { slug: 'action',        label: 'Action',               igdb: { themes: [1] } },
  { slug: 'aventure',      label: 'Aventure',             igdb: { genres: [31] } },
  { slug: 'rpg',           label: 'RPG',                  igdb: { genres: [12] } },
  { slug: 'fps',           label: 'Tir / FPS',            igdb: { genres: [5] } },
  { slug: 'strategie',     label: 'Stratégie',            igdb: { genres: [15, 11, 16] } },
  { slug: 'horreur',       label: 'Horreur',              igdb: { themes: [19] } },
  { slug: 'monde-ouvert',  label: 'Monde ouvert',         igdb: { themes: [38] } },
  { slug: 'survie',        label: 'Survie',               igdb: { themes: [21] } },
  { slug: 'course',        label: 'Course',               igdb: { genres: [10] } },
  { slug: 'sport',         label: 'Sport',                igdb: { genres: [14] } },
  { slug: 'combat',        label: 'Combat',               igdb: { genres: [4] } },
  { slug: 'plateforme',    label: 'Plateforme',           igdb: { genres: [8] } },
  { slug: 'puzzle',        label: 'Réflexion',            igdb: { genres: [9] } },
  { slug: 'simulation',    label: 'Simulation',           igdb: { genres: [13] } },
  { slug: 'independant',   label: 'Indé',                 igdb: { genres: [32] } },
  { slug: 'science-fiction', label: 'Science-fiction',    igdb: { themes: [18] } },
  { slug: 'fantasy',       label: 'Fantasy',              igdb: { themes: [17] } },
  { slug: 'gratuits',      label: 'Free-to-play',         f2g: true },
];

export const findCategory = (slug) => CATEGORIES.find((c) => c.slug === slug);

/** Référentiel donné à Gemini pour traduire une description en filtres IGDB. */
export const IGDB_GENRES = {
  2: 'Point-and-click', 4: 'Fighting', 5: 'Shooter', 7: 'Music', 8: 'Platform',
  9: 'Puzzle', 10: 'Racing', 11: 'Real Time Strategy (RTS)', 12: 'Role-playing (RPG)',
  13: 'Simulator', 14: 'Sport', 15: 'Strategy', 16: 'Turn-based strategy (TBS)',
  24: 'Tactical', 25: "Hack and slash/Beat 'em up", 26: 'Quiz/Trivia', 30: 'Pinball',
  31: 'Adventure', 32: 'Indie', 33: 'Arcade', 34: 'Visual Novel',
  35: 'Card & Board Game', 36: 'MOBA',
};

export const IGDB_THEMES = {
  1: 'Action', 17: 'Fantasy', 18: 'Science fiction', 19: 'Horror', 20: 'Thriller',
  21: 'Survival', 22: 'Historical', 23: 'Stealth', 27: 'Comedy', 28: 'Business',
  31: 'Drama', 32: 'Non-fiction', 33: 'Sandbox', 34: 'Educational', 35: 'Kids',
  38: 'Open world', 39: 'Warfare', 40: 'Party', 41: '4X (explore, expand, exploit, exterminate)',
  43: 'Mystery', 44: 'Romance',
};

/** Modes de jeu IGDB (le « type » de jeu : solo, coop, multi…). */
export const IGDB_MODES = {
  1: 'Single player', 2: 'Multiplayer', 3: 'Co-operative', 4: 'Split screen', 5: 'MMO', 6: 'Battle Royale',
};

/** Plateformes courantes (id IGDB). */
export const IGDB_PLATFORMS = {
  6: 'PC (Windows)', 14: 'Mac', 3: 'Linux', 167: 'PlayStation 5', 48: 'PlayStation 4',
  169: 'Xbox Series X|S', 49: 'Xbox One', 130: 'Nintendo Switch', 508: 'Nintendo Switch 2',
  34: 'Android', 39: 'iOS',
};

/** Genres FreeToGame correspondant (pour le combo « gratuit »). */
export const F2G_CATEGORIES = [
  'mmorpg', 'shooter', 'strategy', 'moba', 'racing', 'sports', 'social', 'sandbox',
  'open-world', 'survival', 'pvp', 'pve', 'pixel', 'voxel', 'zombie', 'turn-based',
  'first-person', 'third-Person', 'top-down', 'tank', 'space', 'sailing', 'side-scroller',
  'superhero', 'permadeath', 'card', 'battle-royale', 'mmo', 'mmofps', 'mmotps', '3d', '2d',
  'anime', 'fantasy', 'sci-fi', 'fighting', 'action-rpg', 'action', 'military', 'martial-arts',
  'flight', 'low-spec', 'tower-defense', 'horror', 'mmorts',
];
