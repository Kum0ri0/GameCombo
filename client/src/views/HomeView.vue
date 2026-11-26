<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import GameRail from '../components/GameRail.vue';
import Icon from '../components/Icon.vue';
import { api } from '../lib/api.js';

const router = useRouter();
const data = ref({ trending: [], recent: [], free: [], categories: [] });
const loading = ref(true);
const error = ref('');
const wish = ref('');

const ideas = [
  'Un jeu d’horreur à faire à deux, dans l’espace',
  'Ambiance cosy, on cultive et on décore',
  'RPG à choix moraux avec une grosse histoire',
  'Course arcade pour jouer entre potes sur Switch',
];

onMounted(async () => {
  try {
    data.value = await api.get('/catalog/home');
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
});

function startCombo(text = wish.value) {
  if (text.trim().length < 5) return;
  router.push({ name: 'combo', query: { q: text.trim() } });
}
</script>

<template>
  <!-- Hero : l'action principale du site, décrire son envie -->
  <section class="relative pt-14 sm:pt-20">
    <h1 class="max-w-3xl font-display text-4xl font-bold leading-[1.05] sm:text-6xl">
      Dis-nous ton envie, on te sert trois jeux.
    </h1>
    <p class="mt-5 max-w-xl text-lg leading-relaxed text-mist">
      Un genre, une ambiance, un thème, une plateforme : GameCombo cherche dans des milliers de jeux et compose ton trio, avec les prix et les boutiques.
    </p>

    <form class="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row" @submit.prevent="startCombo()">
      <label for="home-wish" class="sr-only">Décris les jeux que tu cherches</label>
      <input id="home-wish" v-model="wish" class="field flex-1 py-3.5 text-base" placeholder="Ex. : un jeu post-apo calme, avec de l'exploration" maxlength="600" />
      <button class="btn btn-primary px-6 py-3.5 text-base" :disabled="wish.trim().length < 5">
        <Icon name="combo" :size="18" /> Composer mon combo
      </button>
    </form>

    <ul class="mt-4 flex flex-wrap gap-2" aria-label="Idées de recherche">
      <li v-for="i in ideas" :key="i">
        <button class="rounded-full border border-edge px-3 py-1.5 text-sm text-mist transition hover:border-cyan hover:text-cyan" @click="startCombo(i)">
          {{ i }}
        </button>
      </li>
    </ul>
  </section>

  <p v-if="error" class="mt-10 rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-100">{{ error }}</p>

  <GameRail title="Tendances du moment" subtitle="Les fiches les plus consultées sur IGDB en ce moment" :games="data.trending" :loading="loading" />
  <GameRail title="Sorties récentes" subtitle="Sortis ces 90 derniers jours" :games="data.recent" :loading="loading" />
  <GameRail title="Gratuits à essayer" subtitle="Free-to-play sur PC et navigateur" :games="data.free" :loading="loading" to="/catalogue/gratuits" />

  <!-- Catalogue par catégorie -->
  <section class="mt-20" aria-labelledby="cat-title">
    <h2 id="cat-title" class="section-title">Parcourir le catalogue</h2>
    <p class="mt-1 text-sm text-mist">Choisis une catégorie pour voir tous ses jeux, du plus joué au moins connu.</p>
    <ul class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <li v-for="c in data.categories" :key="c.slug">
        <RouterLink :to="`/catalogue/${c.slug}`" class="cat-tile">
          {{ c.label }}
          <Icon name="chevron" :size="16" class="opacity-60" />
        </RouterLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.cat-tile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  height: 100%;
  border: 1px solid var(--color-edge);
  border-radius: 0.75rem;
  background: linear-gradient(160deg, rgb(138 43 226 / 0.14), transparent 60%), var(--color-hull);
  padding: 1rem;
  font-family: var(--font-display);
  font-weight: 600;
  color: var(--color-ink);
  transition: color 0.15s, border-color 0.15s;
}
.cat-tile:hover,
.cat-tile:focus-visible {
  color: var(--color-cyan);
  border-color: var(--color-cyan);
}
</style>
