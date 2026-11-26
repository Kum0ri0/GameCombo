<script setup>
import { REGIONS, useRegion } from '../stores/region.js';
defineProps({ id: { type: String, default: 'region-select' } });
const region = useRegion();
</script>

<template>
  <div class="relative">
    <label :for="id" class="sr-only">Pays et devise des prix</label>
    <select
      :id="id"
      :value="region.code"
      class="region-select"
      title="Pays et devise des prix"
      @change="region.set($event.target.value)"
    >
      <option v-for="r in REGIONS" :key="r.code" :value="r.code">{{ r.label }} ({{ r.symbol }})</option>
    </select>
  </div>
</template>

<style scoped>
.region-select {
  appearance: none;
  cursor: pointer;
  border: 1px solid var(--color-edge);
  border-radius: 0.5rem;
  background: var(--color-abyss)
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238eaaaa' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")
    no-repeat right 0.6rem center;
  padding: 0.45rem 1.9rem 0.45rem 0.7rem;
  font-family: var(--font-display);
  font-size: 0.85rem;
  color: var(--color-mist);
  transition: color 0.15s, border-color 0.15s;
}
.region-select:hover,
.region-select:focus-visible {
  color: var(--color-cyan);
  border-color: var(--color-cyan);
  outline: none;
}
.region-select option {
  background: var(--color-hull);
  color: var(--color-ink);
}
</style>
