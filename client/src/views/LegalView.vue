<script setup>
import LegalPage from '../components/LegalPage.vue';
</script>

<template>
  <!-- ⚠ À compléter avec tes informations réelles avant la mise en ligne -->
  <LegalPage title="Mentions légales" updated="26 novembre 2026">
    <h2>Éditeur du site</h2>
    <p><strong>GameCombo</strong><br />Responsable de la publication : [Ton nom]<br />Contact : [ton adresse email]</p>

    <h2>Hébergement</h2>
    <p>[Nom de l'hébergeur, adresse, téléphone]</p>

    <h2>Sources des données</h2>
    <ul>
      <li>Fiches de jeux, notes et classifications PEGI : <a href="https://www.igdb.com" target="_blank" rel="noopener">IGDB.com</a> (Twitch Interactive).</li>
      <li>Prix et boutiques PC : <a href="https://www.cheapshark.com" target="_blank" rel="noopener">CheapShark</a>. Les prix sont indiqués en dollars US et peuvent changer à tout moment ; le prix final est celui affiché par la boutique.</li>
      <li>Jeux gratuits : <a href="https://www.freetogame.com" target="_blank" rel="noopener">FreeToGame</a>.</li>
      <li>Recommandations : générées par Google Gemini à partir de ta description. Elles peuvent contenir des erreurs.</li>
    </ul>

    <h2>Propriété intellectuelle</h2>
    <p>Les noms de jeux, jaquettes et marques appartiennent à leurs propriétaires respectifs et sont affichés à titre d'information.</p>

    <h2>Liens d'affiliation</h2>
    <p>Certains liens vers les boutiques passent par CheapShark, qui peut percevoir une commission sur les achats. Le prix payé ne change pas.</p>
  </LegalPage>
</template>
