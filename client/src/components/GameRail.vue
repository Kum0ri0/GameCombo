<script setup>
/* Rangée défilante horizontale (accueil). */
import GameCard from './GameCard.vue';
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  games: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  to: { type: String, default: '' },
});
</script>

<template>
  <section class="mt-16">
    <div class="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 class="section-title">{{ title }}</h2>
        <p v-if="subtitle" class="mt-1 text-sm text-mist">{{ subtitle }}</p>
      </div>
      <RouterLink v-if="to" :to="to" class="shrink-0 font-display text-sm text-lilac transition hover:text-cyan">Tout voir</RouterLink>
    </div>

    <div class="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 rail">
      <div v-for="g in games" :key="g.uid" class="w-[17.5rem] shrink-0 snap-start">
        <GameCard :game="g" />
      </div>
      <template v-if="loading">
        <div v-for="i in 5" :key="i" class="h-[34rem] w-[17.5rem] shrink-0 animate-pulse rounded-2xl border border-edge bg-hull/60" />
      </template>
      <p v-if="!loading && !games.length" class="py-10 text-mist">Rien à afficher pour l'instant. Vérifie que le serveur et les clés API sont configurés.</p>
    </div>
  </section>
</template>

<style scoped>
.rail {
  scrollbar-width: thin;
  scrollbar-color: var(--color-violet) transparent;
}
</style>
