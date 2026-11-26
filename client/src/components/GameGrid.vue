<script setup>
import GameCard from './GameCard.vue';
defineProps({
  games: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  skeletons: { type: Number, default: 8 },
});
</script>

<template>
  <div class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    <GameCard v-for="g in games" :key="g.uid" :game="g" />
    <template v-if="loading">
      <div v-for="i in skeletons" :key="`s${i}`" class="h-[34rem] animate-pulse rounded-2xl border border-edge bg-hull/60" />
    </template>
  </div>
</template>
