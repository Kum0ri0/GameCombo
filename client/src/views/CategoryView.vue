<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import GameGrid from '../components/GameGrid.vue';
import { api } from '../lib/api.js';

const route = useRoute();
const games = ref([]);
const label = ref('');
const page = ref(1);
const hasMore = ref(false);
const loading = ref(false);
const error = ref('');
const categories = ref([]);

api.get('/catalog/categories').then((c) => (categories.value = c)).catch(() => {});

async function load(reset) {
  if (reset) {
    games.value = [];
    page.value = 1;
  }
  loading.value = true;
  error.value = '';
  try {
    const d = await api.get(`/catalog/category/${route.params.slug}?page=${page.value}`);
    label.value = d.category.label;
    document.title = `${d.category.label} · GameCombo`;
    const seen = new Set(games.value.map((g) => g.uid));
    games.value.push(...d.games.filter((g) => !seen.has(g.uid)));
    hasMore.value = d.hasMore;
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

function more() {
  page.value++;
  load(false);
}

watch(() => route.params.slug, () => load(true), { immediate: true });
</script>

<template>
  <section class="pt-12">
    <nav class="text-sm text-mist" aria-label="Fil d'Ariane">
      <RouterLink to="/" class="hover:text-cyan">Accueil</RouterLink> / Catalogue
    </nav>
    <h1 class="mt-2 font-display text-4xl font-bold">{{ label || 'Catalogue' }}</h1>

    <ul class="mt-6 flex gap-2 overflow-x-auto pb-2" aria-label="Autres catégories">
      <li v-for="c in categories" :key="c.slug">
        <RouterLink
          :to="`/catalogue/${c.slug}`"
          class="block whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition hover:border-cyan hover:text-cyan"
          :class="c.slug === route.params.slug ? 'border-violet bg-violet/20 text-ink' : 'border-edge text-mist'"
        >{{ c.label }}</RouterLink>
      </li>
    </ul>

    <p v-if="error" class="mt-8 rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-100">{{ error }}</p>

    <div class="mt-8">
      <GameGrid :games="games" :loading="loading" />
    </div>

    <div class="mt-10 text-center">
      <button v-if="hasMore && !loading" class="btn btn-ghost" @click="more">Afficher plus de jeux</button>
      <p v-else-if="!loading && games.length" class="text-sm text-mist">{{ games.length }} jeux affichés</p>
    </div>
  </section>
</template>
