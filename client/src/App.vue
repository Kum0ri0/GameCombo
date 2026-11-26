<script setup>
import { onMounted } from 'vue';
import AppHeader from './components/AppHeader.vue';
import AppFooter from './components/AppFooter.vue';
import CookieBanner from './components/CookieBanner.vue';
import ToastStack from './components/ToastStack.vue';
import { useAuth } from './stores/auth.js';

const auth = useAuth();
onMounted(() => auth.init());
</script>

<template>
  <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-cyan focus:px-3 focus:py-2 focus:text-abyss">
    Aller au contenu
  </a>
  <AppHeader />
  <main id="main" class="mx-auto max-w-7xl px-4 sm:px-6">
    <RouterView />
  </main>
  <AppFooter />
  <CookieBanner />
  <ToastStack />
</template>
