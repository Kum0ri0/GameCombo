-- GameCombo — schéma PostgreSQL

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  username      VARCHAR(40)  NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Un jeu dans la wishlist d'un utilisateur.
-- game_uid = "igdb-1942" ou "f2g-452" (source + identifiant externe)
CREATE TABLE IF NOT EXISTS wishlist_items (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game_uid   VARCHAR(40)  NOT NULL,
  game       JSONB        NOT NULL,          -- instantané de la carte (nom, jaquette, note…)
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, game_uid)
);

-- Un combo de 3 jeux : généré par l'IA ou composé à la main.
CREATE TABLE IF NOT EXISTS combos (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      VARCHAR(80)  NOT NULL,
  prompt     TEXT,                            -- la demande d'origine (combo IA)
  origin     VARCHAR(10)  NOT NULL DEFAULT 'custom' CHECK (origin IN ('ai', 'custom')),
  games      JSONB        NOT NULL,           -- tableau de 1 à 3 cartes
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wishlist_user ON wishlist_items(user_id);
CREATE INDEX IF NOT EXISTS idx_combos_user   ON combos(user_id);
