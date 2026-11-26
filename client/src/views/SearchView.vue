<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import GameGrid from '../components/GameGrid.vue';
import { api } from '../lib/api.js';

const route = useRoute();
const games = ref([]);
const loading = ref(false);
const error = ref('');

watch(
  () => route.query.q,
  async (q) => {
    if (!q) return;
    loading.value = true;
    error.value = '';
    games.value = [];
    try {
      games.value = (await api.get(`/catalog/search?q=${encodeURIComponent(q)}`)).games;
    } catch (e) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);
</script>

<template>
  <section class="pt-12">
    <h1 class="font-display text-3xl font-bold sm:text-4xl">Résultats pour « {{ route.query.q }} »</h1>
    <p v-if="!loading && !error" class="mt-2 text-mist">{{ games.length }} jeu{{ games.length > 1 ? 'x' : '' }} trouvé{{ games.length > 1 ? 's' : '' }}</p>
    <p v-if="error" class="mt-8 rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-100">{{ error }}</p>

    <div v-if="!loading && !error && !games.length" class="mt-10 max-w-lg rounded-2xl border border-edge bg-hull/70 p-6">
      <p class="text-ink">Aucun jeu ne porte ce nom.</p>
      <p class="mt-1 text-sm text-mist">Vérifie l'orthographe, ou décris plutôt ce que tu veux jouer :</p>
      <RouterLink :to="{ name: 'combo', query: { q: route.query.q } }" class="btn btn-primary mt-4">Composer un combo avec ces mots</RouterLink>
    </div>

    <div class="mt-8"><GameGrid :games="games" :loading="loading" /></div>
  </section>
</template>
