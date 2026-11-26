<script setup>
import { ref, watch } from 'vue';
import { useCookieConsent } from '../lib/consent.js';
import Icon from './Icon.vue';

const { consent, open, acceptAll, rejectAll, save } = useCookieConsent();
const details = ref(false);
const analytics = ref(consent.analytics);
watch(open, (o) => o && (analytics.value = consent.analytics));
</script>

<template>
  <Transition name="slide">
    <section
      v-if="open"
      class="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-edge bg-hull/95 p-5 shadow-2xl shadow-violet/20 backdrop-blur sm:inset-x-6"
      role="dialog"
      aria-labelledby="cookie-title"
    >
      <div class="flex items-start gap-3">
        <span class="mt-0.5 text-lilac"><Icon name="cookie" :size="24" /></span>
        <div class="flex-1">
          <h2 id="cookie-title" class="font-display text-lg font-semibold">Cookies</h2>
          <p class="mt-1 text-sm leading-relaxed text-mist">
            On utilise un cookie pour garder ta session et le stockage du navigateur pour ta wishlist.
            Ils sont nécessaires au site. La mesure d'audience reste désactivée sans ton accord.
            <RouterLink to="/cookies" class="text-lilac underline-offset-2 hover:text-cyan hover:underline">En savoir plus</RouterLink>
          </p>

          <div v-if="details" class="mt-4 space-y-3 rounded-lg border border-edge p-3 text-sm">
            <label class="flex items-center justify-between gap-4">
              <span><strong class="text-ink">Nécessaires</strong><br /><span class="text-mist">Session, wishlist, ce choix</span></span>
              <input type="checkbox" checked disabled class="h-5 w-5 accent-violet" />
            </label>
            <label class="flex items-center justify-between gap-4">
              <span><strong class="text-ink">Mesure d'audience</strong><br /><span class="text-mist">Statistiques de visite anonymes</span></span>
              <input v-model="analytics" type="checkbox" class="h-5 w-5 accent-violet" />
            </label>
          </div>

          <div class="mt-4 flex flex-wrap gap-2">
            <button class="btn btn-primary" @click="acceptAll">Tout accepter</button>
            <button class="btn btn-ghost" @click="rejectAll">Tout refuser</button>
            <button v-if="!details" class="btn text-mist hover:text-cyan" @click="details = true">Personnaliser</button>
            <button v-else class="btn text-mist hover:text-cyan" @click="save(analytics)">Enregistrer mes choix</button>
          </div>
        </div>
      </div>
    </section>
  </Transition>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: transform 0.3s ease, opacity 0.3s ease;
}
.slide-enter-from,
.slide-leave-to {
  transform: translateY(20px);
  opacity: 0;
}
</style>
