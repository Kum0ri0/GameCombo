import { defineStore } from 'pinia';
import { api } from '../lib/api.js';
import { useWishlist } from './wishlist.js';

export const useAuth = defineStore('auth', {
  state: () => ({ user: null, ready: false }),
  getters: {
    isLogged: (s) => !!s.user,
  },
  actions: {
    async init() {
      try {
        this.user = (await api.get('/auth/me')).user;
      } catch {
        this.user = null;
      }
      this.ready = true;
      await useWishlist().load();
    },
    async login(email, password) {
      this.user = (await api.post('/auth/login', { email, password })).user;
      await useWishlist().syncAfterLogin();
    },
    async register(username, email, password) {
      this.user = (await api.post('/auth/register', { username, email, password })).user;
      await useWishlist().syncAfterLogin();
    },
    async logout() {
      await api.post('/auth/logout');
      this.user = null;
      await useWishlist().load();
    },
    async deleteAccount() {
      await api.del('/auth/me');
      this.user = null;
      await useWishlist().load();
    },
  },
});
