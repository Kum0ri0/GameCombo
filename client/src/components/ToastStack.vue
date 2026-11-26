<script setup>
import { useToast } from '../stores/toast.js';
const toast = useToast();
</script>

<template>
  <div class="pointer-events-none fixed right-4 top-20 z-50 grid gap-2" aria-live="polite">
    <TransitionGroup name="toast">
      <p
        v-for="t in toast.items"
        :key="t.id"
        class="rounded-lg border px-4 py-2.5 text-sm shadow-lg backdrop-blur"
        :class="t.kind === 'error' ? 'border-red-500/50 bg-red-950/90 text-red-100' : 'border-violet/50 bg-hull/95 text-ink'"
      >
        {{ t.text }}
      </p>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.25s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(16px);
}
</style>
