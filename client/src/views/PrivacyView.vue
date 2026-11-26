<script setup>
import LegalPage from '../components/LegalPage.vue';
</script>

<template>
  <!-- ⚠ Modèle à relire et adapter à ta situation (ce n'est pas un avis juridique) -->
  <LegalPage title="Politique de confidentialité" updated="26 novembre 2026">
    <p>Cette page explique quelles données GameCombo collecte, pourquoi, et comment exercer tes droits (RGPD).</p>

    <h2>Données collectées</h2>
    <table>
      <thead><tr><th>Donnée</th><th>Pourquoi</th><th>Durée</th></tr></thead>
      <tbody>
        <tr><td>Email, pseudo, mot de passe (chiffré avec bcrypt)</td><td>Créer et sécuriser ton compte</td><td>Jusqu'à la suppression du compte</td></tr>
        <tr><td>Wishlist et combos</td><td>Les retrouver sur tous tes appareils</td><td>Jusqu'à leur suppression ou celle du compte</td></tr>
        <tr><td>Descriptions saisies dans Combo IA</td><td>Générer ton combo ; enregistrées seulement si tu sauvegardes le combo</td><td>Comme le combo</td></tr>
      </tbody>
    </table>

    <h2>Partage avec des services tiers</h2>
    <ul>
      <li><strong>Google Gemini</strong> reçoit le texte que tu tapes dans Combo IA pour proposer des jeux. N'y écris pas d'informations personnelles.</li>
      <li><strong>IGDB, IsThereAnyDeal, CheapShark, FreeToGame, Nintendo eShop et Microsoft Store</strong> reçoivent uniquement des noms ou identifiants de jeux et le pays choisi pour les prix, jamais tes données de compte.</li>
      <li>Les jaquettes et icônes de boutiques sont chargées depuis les serveurs d'IGDB, FreeToGame et CheapShark, qui voient donc ton adresse IP.</li>
    </ul>
    <p>Tes données ne sont ni vendues ni utilisées à des fins publicitaires.</p>

    <h2>Tes droits</h2>
    <p>Tu peux accéder à tes données, les corriger ou les supprimer. La suppression du compte se fait directement depuis l'onglet <RouterLink to="/compte">Compte</RouterLink> et efface aussi ta wishlist et tes combos. Pour toute autre demande : [ton adresse email]. Tu peux aussi saisir la <a href="https://www.cnil.fr" target="_blank" rel="noopener">CNIL</a>.</p>
  </LegalPage>
</template>
