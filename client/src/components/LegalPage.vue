<script setup>
defineProps({ title: { type: String, required: true }, updated: { type: String, default: '' } });
</script>

<template>
  <article class="legal mx-auto max-w-2xl pt-14">
    <h1 class="font-display text-4xl font-bold">{{ title }}</h1>
    <p v-if="updated" class="mt-2 text-sm text-mist">Dernière mise à jour : {{ updated }}</p>
    <div class="mt-8"><slot /></div>
  </article>
</template>

<style scoped>
.legal :deep(h2) {
  margin-top: 2.25rem;
  font-size: 1.35rem;
  font-weight: 600;
}
.legal :deep(p),
.legal :deep(li) {
  margin-top: 0.75rem;
  line-height: 1.7;
  color: var(--color-mist);
}
.legal :deep(ul) {
  list-style: disc;
  padding-left: 1.25rem;
}
.legal :deep(strong) {
  color: var(--color-ink);
}
.legal :deep(a) {
  color: var(--color-lilac);
}
.legal :deep(a:hover) {
  color: var(--color-cyan);
}
.legal :deep(table) {
  margin-top: 1rem;
  width: 100%;
  font-size: 0.875rem;
  border-collapse: collapse;
}
.legal :deep(th),
.legal :deep(td) {
  border: 1px solid var(--color-edge);
  padding: 0.5rem 0.75rem;
  text-align: left;
  vertical-align: top;
  color: var(--color-mist);
}
.legal :deep(th) {
  color: var(--color-ink);
  background: var(--color-hull);
}
</style>
