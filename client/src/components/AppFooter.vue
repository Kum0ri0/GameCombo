<script setup>
import { useCookieConsent } from '../lib/consent.js';
import AppLogo from './AppLogo.vue';
const { reopen } = useCookieConsent();
const year = new Date().getFullYear();
</script>

<template>
  <footer class="mt-24 border-t border-edge/70 bg-hull/60">
    <div class="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
      <div class="max-w-sm">
        <AppLogo />
        <p class="mt-4 text-sm leading-relaxed text-mist">
          Décris ce que tu as envie de jouer, GameCombo te propose trois jeux qui vont ensemble.
        </p>
      </div>

      <nav aria-label="Informations légales">
        <h2 class="font-display text-sm font-semibold text-ink">Informations</h2>
        <ul class="mt-3 space-y-2 text-sm">
          <li><RouterLink class="footer-link" to="/mentions-legales">Mentions légales</RouterLink></li>
          <li><RouterLink class="footer-link" to="/confidentialite">Politique de confidentialité</RouterLink></li>
          <li><RouterLink class="footer-link" to="/cookies">Politique cookies</RouterLink></li>
          <li><button class="footer-link" type="button" @click="reopen">Gérer mes cookies</button></li>
        </ul>
      </nav>

      <div>
        <h2 class="font-display text-sm font-semibold text-ink">Données fournies par</h2>
        <ul class="mt-3 space-y-2 text-sm">
          <li><a class="footer-link" href="https://www.igdb.com" target="_blank" rel="noopener">IGDB.com</a> : fiches, notes, PEGI</li>
          <li><a class="footer-link" href="https://isthereanydeal.com" target="_blank" rel="noopener">IsThereAnyDeal</a> et <a class="footer-link" href="https://www.cheapshark.com" target="_blank" rel="noopener">CheapShark</a> : prix PC</li>
          <li>Nintendo eShop et Microsoft Store : prix console</li>
          <li><a class="footer-link" href="https://www.freetogame.com" target="_blank" rel="noopener">FreeToGame</a> : jeux gratuits</li>
          <li>Google Gemini : recommandations</li>
        </ul>
      </div>
    </div>
    <p class="border-t border-edge/50 py-5 text-center text-xs text-mist">© {{ year }} GameCombo</p>
  </footer>
</template>

<style scoped>
.footer-link {
  color: var(--color-mist);
  transition: color 0.15s;
}
.footer-link:hover,
.footer-link:focus-visible {
  color: var(--color-cyan);
}
</style>
