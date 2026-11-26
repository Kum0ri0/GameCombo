<script setup>
/**
 * Logo du header. Dépose ton image dans client/public/logo.png :
 * elle s'affiche automatiquement. Sinon, le logotype texte sert de remplacement.
 */
import { ref } from 'vue';
const failed = ref(false);
const logoSrc = "/logo.png"; // lié dynamiquement pour que Vite ne l’exige pas au build
</script>

<template>
  <RouterLink to="/" class="group flex items-center gap-2.5" aria-label="GameCombo, accueil">
    <img
      v-if="!failed"
      :src="logoSrc"
      alt="GameCombo"
      class="h-9 w-auto sm:h-10"
      @error="failed = true"
    />
    <template v-else>
      <span class="flex h-8 items-end gap-[3px]" aria-hidden="true">
        <span class="h-6 w-2.5 rounded-sm bg-violet transition group-hover:h-7" />
        <span class="h-8 w-2.5 rounded-sm bg-cyan" />
        <span class="h-6 w-2.5 rounded-sm bg-violet transition group-hover:h-7" />
      </span>
      <span class="font-display text-xl font-bold tracking-tight text-ink">
        Game<span class="text-cyan">Combo</span>
      </span>
    </template>
  </RouterLink>
</template>
