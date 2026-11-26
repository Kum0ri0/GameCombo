<script setup>
import LegalPage from '../components/LegalPage.vue';
import { useCookieConsent } from '../lib/consent.js';
const { consent, reopen } = useCookieConsent();
</script>

<template>
  <LegalPage title="Politique cookies" updated="26 novembre 2026">
    <p>GameCombo utilise le moins de traceurs possible. Voici la liste complète.</p>

    <table>
      <thead><tr><th>Nom</th><th>Type</th><th>Rôle</th><th>Durée</th></tr></thead>
      <tbody>
        <tr><td>gc_session</td><td>Cookie nécessaire</td><td>Garder ta connexion</td><td>30 jours</td></tr>
        <tr><td>gc_wishlist</td><td>Stockage local nécessaire</td><td>Wishlist des visiteurs non connectés</td><td>Jusqu'à effacement</td></tr>
        <tr><td>gc_draft</td><td>Stockage local nécessaire</td><td>Brouillon de ton combo personnalisé</td><td>Jusqu'à effacement</td></tr>
        <tr><td>gc_consent</td><td>Stockage local nécessaire</td><td>Mémoriser ton choix sur les cookies</td><td>Jusqu'à effacement</td></tr>
      </tbody>
    </table>

    <h2>Mesure d'audience</h2>
    <p>Aucun outil de statistiques n'est installé pour l'instant. S'il l'est un jour, il ne se lancera qu'avec ton accord.</p>
    <p>Ton choix actuel : <strong>{{ consent.analytics ? 'accepté' : 'refusé' }}</strong>.</p>
    <button class="btn btn-ghost mt-4" @click="reopen">Modifier mon choix</button>
  </LegalPage>
</template>
