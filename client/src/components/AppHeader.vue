<script setup>
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppLogo from './AppLogo.vue';
import Icon from './Icon.vue';
import RegionSelect from './RegionSelect.vue';
import { useAuth } from '../stores/auth.js';
import { useWishlist } from '../stores/wishlist.js';

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const wishlist = useWishlist();

const q = ref('');
const menuOpen = ref(false);

watch(() => route.fullPath, () => {
  menuOpen.value = false;
  if (route.name === 'search') q.value = String(route.query.q || '');
});

function submit() {
  const term = q.value.trim();
  if (term.length < 2) return;
  router.push({ name: 'search', query: { q: term } });
}

const links = [
  { to: '/', label: 'Accueil', icon: 'home' },
  { to: '/combo', label: 'Combo IA', icon: 'combo' },
  { to: '/collection', label: 'Ma collection', icon: 'heart' },
];
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-edge/70 bg-abyss/85 backdrop-blur-md">
    <!-- Trait BlueViolet lumineux sous le header -->
    <div class="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-violet to-transparent opacity-70" />

    <div class="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
      <AppLogo />

      <form class="relative ml-2 hidden flex-1 lg:block" role="search" @submit.prevent="submit">
        <label for="header-search" class="sr-only">Rechercher un jeu</label>
        <input
          id="header-search"
          v-model="q"
          type="search"
          placeholder="Rechercher un jeu…"
          class="field max-w-md pl-10"
          autocomplete="off"
        />
        <button type="submit" class="icon-btn absolute left-1 top-1/2 -translate-y-1/2" aria-label="Lancer la recherche">
          <Icon name="search" :size="18" />
        </button>
      </form>

      <RegionSelect id="region-desktop" class="ml-auto hidden lg:block" />

      <nav class="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
        <RouterLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="nav-link"
          :class="{ 'is-active': l.to === '/' ? route.path === '/' : route.path.startsWith(l.to) }"
        >
          <Icon :name="l.icon" :size="18" />
          <span>{{ l.label }}</span>
          <span v-if="l.to === '/collection' && wishlist.count" class="rounded-full bg-violet px-1.5 text-xs font-semibold text-white">
            {{ wishlist.count }}
          </span>
        </RouterLink>
        <RouterLink to="/compte" class="nav-link" :class="{ 'is-active': route.path === '/compte' }">
          <Icon name="user" :size="18" />
          <span>{{ auth.user ? auth.user.username : 'Compte' }}</span>
        </RouterLink>
      </nav>

      <button class="icon-btn ml-auto lg:hidden" :aria-expanded="menuOpen" aria-controls="mobile-menu" aria-label="Menu" @click="menuOpen = !menuOpen">
        <Icon :name="menuOpen ? 'close' : 'menu'" :size="24" />
      </button>
    </div>

    <!-- Menu mobile -->
    <div v-if="menuOpen" id="mobile-menu" class="border-t border-edge px-4 pb-4 lg:hidden">
      <form class="relative my-3" role="search" @submit.prevent="submit">
        <input v-model="q" type="search" placeholder="Rechercher un jeu…" class="field pl-10" aria-label="Rechercher un jeu" />
        <Icon name="search" :size="18" class="absolute left-3 top-1/2 -translate-y-1/2 text-mist" />
      </form>
      <nav class="grid gap-1" aria-label="Navigation mobile">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="nav-link">
          <Icon :name="l.icon" :size="18" /> {{ l.label }}
        </RouterLink>
        <RouterLink to="/compte" class="nav-link"><Icon name="user" :size="18" /> Compte</RouterLink>
      </nav>
      <div class="mt-3 flex items-center justify-between gap-3 px-3 text-sm text-mist">
        <span>Prix affichés pour</span>
        <RegionSelect id="region-mobile" />
      </div>
    </div>
  </header>
</template>

<style scoped>
.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  font-family: var(--font-display);
  font-weight: 500;
  font-size: 0.95rem;
  color: var(--color-mist);
  transition: color 0.15s, background-color 0.15s;
}
.nav-link:hover,
.nav-link:focus-visible {
  color: var(--color-cyan);
}
.nav-link.is-active {
  color: var(--color-ink);
  background: rgb(138 43 226 / 0.16);
  box-shadow: inset 0 -2px 0 var(--color-violet);
}
</style>
