<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Icon from '../components/Icon.vue';
import { formatDate } from '../lib/format.js';
import { useAuth } from '../stores/auth.js';
import { useWishlist } from '../stores/wishlist.js';
import { useToast } from '../stores/toast.js';

const auth = useAuth();
const wishlist = useWishlist();
const toast = useToast();
const route = useRoute();
const router = useRouter();

const mode = ref('login');
const form = ref({ username: '', email: '', password: '' });
const error = ref('');
const busy = ref(false);

async function submit() {
  error.value = '';
  busy.value = true;
  try {
    if (mode.value === 'login') await auth.login(form.value.email, form.value.password);
    else await auth.register(form.value.username, form.value.email, form.value.password);
    toast.show(`Bienvenue ${auth.user.username} !`);
    form.value.password = '';
    const redirect = String(route.query.redirect || '');
    if (redirect.startsWith('/')) router.push(redirect);
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}

async function logout() {
  await auth.logout();
  toast.show('Tu es déconnecté.');
}

async function removeAccount() {
  if (!confirm('Supprimer ton compte, ta wishlist et tes combos ? Cette action est définitive.')) return;
  await auth.deleteAccount();
  toast.show('Compte supprimé.');
}
</script>

<template>
  <section class="mx-auto max-w-md pt-14">
    <!-- Connecté -->
    <template v-if="auth.user">
      <h1 class="font-display text-4xl font-bold">Salut {{ auth.user.username }}</h1>
      <dl class="mt-8 space-y-4 rounded-2xl border border-edge bg-hull/80 p-6 text-sm">
        <div class="flex justify-between gap-4"><dt class="text-mist">Email</dt><dd>{{ auth.user.email }}</dd></div>
        <div class="flex justify-between gap-4"><dt class="text-mist">Membre depuis</dt><dd>{{ formatDate(auth.user.createdAt) }}</dd></div>
        <div class="flex justify-between gap-4"><dt class="text-mist">Jeux en wishlist</dt><dd>{{ wishlist.count }}</dd></div>
      </dl>
      <div class="mt-6 flex flex-wrap gap-2">
        <RouterLink to="/collection" class="btn btn-primary"><Icon name="heart" :size="16" /> Ma collection</RouterLink>
        <button class="btn btn-ghost" @click="logout"><Icon name="logout" :size="16" /> Se déconnecter</button>
      </div>
      <button class="mt-10 text-sm text-mist underline-offset-2 hover:text-red-300 hover:underline" @click="removeAccount">
        Supprimer mon compte
      </button>
    </template>

    <!-- Connexion / inscription -->
    <template v-else>
      <h1 class="font-display text-4xl font-bold">{{ mode === 'login' ? 'Connexion' : 'Créer un compte' }}</h1>
      <p class="mt-2 text-mist">Ton compte garde ta wishlist et tes combos sur tous tes appareils.</p>

      <div class="mt-8 grid grid-cols-2 rounded-lg border border-edge p-1" role="tablist">
        <button role="tab" :aria-selected="mode === 'login'" class="tab" :class="{ 'is-on': mode === 'login' }" @click="mode = 'login'; error = ''">Connexion</button>
        <button role="tab" :aria-selected="mode === 'register'" class="tab" :class="{ 'is-on': mode === 'register' }" @click="mode = 'register'; error = ''">Inscription</button>
      </div>

      <form class="mt-6 space-y-4" @submit.prevent="submit">
        <div v-if="mode === 'register'">
          <label for="f-user" class="mb-1.5 block text-sm text-mist">Pseudo</label>
          <input id="f-user" v-model="form.username" class="field" required minlength="2" maxlength="40" autocomplete="nickname" />
        </div>
        <div>
          <label for="f-email" class="mb-1.5 block text-sm text-mist">Email</label>
          <input id="f-email" v-model="form.email" type="email" class="field" required autocomplete="email" />
        </div>
        <div>
          <label for="f-pass" class="mb-1.5 block text-sm text-mist">Mot de passe</label>
          <input
            id="f-pass"
            v-model="form.password"
            type="password"
            class="field"
            required
            :minlength="mode === 'register' ? 8 : 1"
            :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
          />
          <p v-if="mode === 'register'" class="mt-1 text-xs text-mist">8 caractères minimum.</p>
        </div>
        <p v-if="error" class="rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-100" role="alert">{{ error }}</p>
        <button class="btn btn-primary w-full py-3" :disabled="busy">
          {{ busy ? 'Un instant…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte' }}
        </button>
        <p v-if="mode === 'register'" class="text-xs text-mist">
          En créant un compte, tu acceptes notre <RouterLink to="/confidentialite" class="text-lilac hover:text-cyan">politique de confidentialité</RouterLink>.
        </p>
        <p v-if="wishlist.count" class="text-xs text-mist">Les {{ wishlist.count }} jeux de ta wishlist actuelle seront ajoutés à ton compte.</p>
      </form>
    </template>
  </section>
</template>

<style scoped>
.tab {
  border-radius: 0.4rem;
  padding: 0.5rem;
  font-family: var(--font-display);
  font-weight: 600;
  color: var(--color-mist);
  transition: color 0.15s, background-color 0.15s;
}
.tab:hover {
  color: var(--color-cyan);
}
.tab.is-on {
  background: rgb(138 43 226 / 0.25);
  color: var(--color-ink);
}
</style>
