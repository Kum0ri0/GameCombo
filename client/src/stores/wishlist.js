/**
 * Wishlist : en local (navigateur) pour les visiteurs, dans PostgreSQL une fois connecté.
 * À la connexion, la wishlist locale est fusionnée dans le compte.
 */
import { defineStore } from 'pinia';
import { api } from '../lib/api.js';
import { useAuth } from './auth.js';

const KEY = 'gc_wishlist';
const readLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};
const writeLocal = (games) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(games));
  } catch {
    /* stockage plein ou désactivé */
  }
};

/** Retire les champs volatils (prix, raison IA) avant sauvegarde. */
const snapshot = ({ price, reason, addedAt, ...g }) => g;

export const useWishlist = defineStore('wishlist', {
  state: () => ({ games: [], loading: false, error: '' }),
  getters: {
    has: (s) => (uid) => s.games.some((g) => g.uid === uid),
    count: (s) => s.games.length,
  },
  actions: {
    async load() {
      const auth = useAuth();
      this.error = '';
      if (!auth.isLogged) {
        this.games = readLocal();
        return;
      }
      this.loading = true;
      try {
        this.games = (await api.get('/me/wishlist')).games;
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },
    async syncAfterLogin() {
      const local = readLocal();
      if (local.length) {
        try {
          await api.post('/me/wishlist/merge', { games: local });
          localStorage.removeItem(KEY);
        } catch {
          /* on garde la copie locale pour une prochaine tentative */
        }
      }
      await this.load();
    },
    async toggle(game) {
      return this.has(game.uid) ? this.remove(game.uid) : this.add(game);
    },
    async add(game) {
      const g = snapshot(game);
      this.games = [g, ...this.games.filter((x) => x.uid !== g.uid)];
      if (useAuth().isLogged) {
        try {
          await api.post('/me/wishlist', { game: g });
        } catch (e) {
          this.games = this.games.filter((x) => x.uid !== g.uid);
          throw e;
        }
      } else writeLocal(this.games);
    },
    async remove(uid) {
      const before = this.games;
      this.games = this.games.filter((x) => x.uid !== uid);
      if (useAuth().isLogged) {
        try {
          await api.del(`/me/wishlist/${encodeURIComponent(uid)}`);
        } catch (e) {
          this.games = before;
          throw e;
        }
      } else writeLocal(this.games);
    },
  },
});
