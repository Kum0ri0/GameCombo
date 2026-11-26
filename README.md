# GameCombo

Décris ce que tu as envie de jouer : GameCombo te compose un **combo de 3 jeux**, avec la jaquette, la note, le PEGI, le prix, les boutiques et les plateformes.

- **Stack** : Vue 3 + Vite + Tailwind CSS v4 (front) · Node.js + Express (API) · PostgreSQL (comptes, wishlists, combos)
- **Charte** : fond `#020F0F`, reflets BlueViolet `#8A2BE2`, survol Cyan `#00FFFF` · polices Chakra Petch (titres) et Instrument Sans (texte), hébergées localement

## Rôle de chaque API

| API | Rôle dans GameCombo | Clé |
|---|---|---|
| **IGDB** (Twitch) | Fiches : nom, jaquette, description, note /100, PEGI, plateformes, genres. Tendances (PopScore), sorties récentes, catalogue par catégorie, recherche du header | Oui : Client ID + Client Secret Twitch |
| **CheapShark** | Prix PC le plus bas, réductions et liens vers les boutiques (Steam, GOG, Humble…). Prix en **dollars US** | Non |
| **FreeToGame** | Catégorie *Free-to-play*, rangée « Gratuits à essayer », combos « jeux gratuits » | Non |
| **Gemini** | 1) traduit ta description en filtres IGDB + titres suggérés · 2) **embeddings** (`gemini-embedding-001`) pour mesurer la pertinence · 3) choisit les 3 meilleurs parmi des jeux **réels** et explique pourquoi | Oui |

Toutes les API sont appelées **par le serveur** : les clés ne sont jamais envoyées au navigateur, et IGDB/FreeToGame refusent de toute façon les appels directs depuis un navigateur (CORS).

## Les règles du combo
Toutes les règles sont dans [`server/src/services/rules.js`](server/src/services/rules.js) (poids et seuils modifiables en haut du fichier). Elles sont aussi affichées sur la page `/combo`.

**3 règles principales**, appliquées dans l'ordre :
1. **Respect des contraintes** : ce que l'utilisateur exige clairement (genre, thème, type de jeu, plateforme, gratuit, récent) est obligatoire. Un jeu qui en rate un est écarté.
2. **Pertinence** : la demande et la description de chaque jeu sont transformées en embeddings ; la proximité de sens fait 60 % du score.
3. **Diversité du trio** : jamais deux jeux de la même série/franchise, et un jeu trop proche d'un jeu déjà choisi est écarté (méthode MMR).

**Règles secondaires** (40 % du score, elles départagent) : genre (10 %), thème / ambiance (8 %), type de jeu solo/coop/multi (8 %), note (8 %), popularité (3 %), récence (3 %). Une règle qui ne concerne pas la demande rend son poids à la pertinence.

Gemini choisit ensuite 3 jeux dans les 12 premiers ; le serveur revérifie la règle 3 et complète si besoin. Si Gemini est indisponible, les règles choisissent seules, et les embeddings passent en calcul local simplifié.

## Installation

### 1. Clés API
```bash
cp server/.env.example server/.env
```
Remplis `server/.env` :
- `IGDB_CLIENT_ID` / `IGDB_CLIENT_SECRET` : sur https://dev.twitch.tv/console/apps
- `GEMINI_API_KEY` : sur https://aistudio.google.com/apikey
- `JWT_SECRET` : une longue chaîne aléatoire (`openssl rand -hex 32`)

> Ne commite jamais `server/.env` (il est dans `.gitignore`).

### 2a. Avec Docker (le plus simple)
```bash
docker compose up --build
```
Ouvre http://localhost:3000. Les tables PostgreSQL sont créées automatiquement au démarrage.

### 2b. Sans Docker (développement)
Il te faut Node.js 22.9+ et un PostgreSQL local (ou juste la base : `docker compose up db`).
```bash
# Terminal 1 : API
cd server && npm install && npm run dev        # http://localhost:3000

# Terminal 2 : front avec rechargement à chaud
cd client && npm install && npm run dev        # http://localhost:5173
```
Vite relaie `/api/*` vers le serveur Node, donc le cookie de session fonctionne sans configuration CORS.

## Logo
Dépose ton image dans **`client/public/logo.png`**. Elle remplace automatiquement le logotype texte du header et du footer (hauteur affichée : 40 px, garde un fond transparent).

## Pages
| URL | Contenu |
|---|---|
| `/` | Accueil : champ « Dis-nous ton envie », tendances, sorties récentes, gratuits, catégories |
| `/catalogue/:categorie` | Tous les jeux d'une catégorie, triés par popularité, pagination « Afficher plus » |
| `/combo` | Combo IA : description libre → 3 cartes + raison de chaque choix, sauvegarde |
| `/collection` | Wishlist, atelier « Composer mon combo » (3 emplacements), combos sauvegardés |
| `/compte` | Connexion / inscription (email + mot de passe), déconnexion, suppression du compte |
| `/recherche?q=` | Résultats de la barre de recherche du header |
| `/mentions-legales`, `/confidentialite`, `/cookies` | Pages légales (à compléter avec tes infos) + bandeau cookies |

## Carte jeu
Ordre imposé : **nom** → **jaquette** (badge PEGI) → **note** (étoiles + /100) → **prix** → **description** (« Lire la suite ») → **où le trouver** (boutiques + plateformes). Le cœur ajoute le jeu à la wishlist.

Les visiteurs ont une wishlist stockée dans le navigateur ; à la connexion elle est fusionnée dans leur compte.

## API interne (Express)
```
GET    /api/catalog/home                 tendances + récents + gratuits + catégories
GET    /api/catalog/category/:slug?page= liste d'une catégorie
GET    /api/catalog/search?q=            recherche IGDB
GET    /api/catalog/price?title=         prix CheapShark
POST   /api/combo        { prompt }      combo IA (limité à 6/min par IP)
POST   /api/auth/register|login|logout   session en cookie httpOnly (JWT, 30 jours)
GET    /api/auth/me    DELETE /api/auth/me
GET    /api/me/wishlist  POST /api/me/wishlist  POST /api/me/wishlist/merge  DELETE /api/me/wishlist/:uid
GET    /api/me/combos    POST /api/me/combos    DELETE /api/me/combos/:id
```

## Structure
```
server/src/
  index.js                 Express, sécurité (helmet, CSP), service du front compilé
  db/schema.sql            tables users, wishlist_items, combos
  services/igdb.js         token Twitch, requêtes Apicalypse, normalisation, PEGI
  services/cheapshark.js   prix et boutiques
  services/freetogame.js   jeux gratuits
  services/gemini.js       analyse de la demande + choix du trio
  services/categories.js   catégories du catalogue, référentiels IGDB
  routes/                  catalog, combo, auth, library (wishlist + combos)
client/src/
  components/              AppHeader, AppFooter, GameCard, GameRail, CookieBanner…
  views/                   Home, Category, Combo, Collection, Account, Search, pages légales
  stores/                  auth, wishlist (Pinia)
```

## À savoir
- **Prix** : CheapShark ne couvre que le PC et affiche des prix en USD. Pour les jeux console, la carte montre les liens officiels (PlayStation Store, eShop…) fournis par IGDB.
- **Quotas** : IGDB limite à 4 requêtes/s. Les réponses sont mises en cache en mémoire (1 h à 24 h selon les données).
- **Modèle Gemini** : modifiable via `GEMINI_MODEL` dans `.env` si Google en publie un plus récent.
- **Mentions légales et confidentialité** : remplace les `[crochets]` par tes informations avant la mise en ligne.
