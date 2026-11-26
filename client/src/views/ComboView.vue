<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import GameCard from '../components/GameCard.vue';
import Icon from '../components/Icon.vue';
import { api } from '../lib/api.js';
import { useAuth } from '../stores/auth.js';
import { useToast } from '../stores/toast.js';

const route = useRoute();
const router = useRouter();
const auth = useAuth();
const toast = useToast();

const prompt = ref(String(route.query.q || ''));
const combo = ref(null);
const loading = ref(false);
const error = ref('');
const saved = ref(false);
const step = ref(0);
const rules = ref(null); // les 3 règles principales + règles secondaires (définies côté serveur)
const showRules = ref(false);

const steps = [
  'Gemini analyse ton envie…',
  'Recherche dans IGDB et FreeToGame…',
  'Règle 1 : on écarte ce qui ne respecte pas tes contraintes…',
  'Règle 2 : calcul de la pertinence (embeddings)…',
  'Règle 3 : on compose un trio varié…',
];
let timer;

const ideas = [
  { label: 'Soirée frissons', text: 'Des jeux d’horreur psychologique, ambiance oppressante, pas trop longs' },
  { label: 'Cosy', text: 'Jeux relaxants et mignons, gestion de ferme ou de village' },
  { label: 'Entre potes', text: 'Jeux coop en ligne à 4, fun et chaotiques' },
  { label: 'Gratuit', text: 'Des jeux gratuits de tir en équipe sur PC' },
  { label: 'Grande épopée', text: 'RPG fantasy en monde ouvert avec une histoire marquante' },
];

async function generate() {
  const text = prompt.value.trim();
  if (text.length < 5 || loading.value) return;
  router.replace({ query: { q: text } });
  loading.value = true;
  error.value = '';
  combo.value = null;
  saved.value = false;
  step.value = 0;
  timer = setInterval(() => (step.value = Math.min(step.value + 1, steps.length - 1)), 2200);
  try {
    combo.value = await api.post('/combo', { prompt: text });
  } catch (e) {
    error.value = e.message;
  } finally {
    clearInterval(timer);
    loading.value = false;
  }
}

async function save() {
  if (!auth.isLogged) {
    toast.show('Crée un compte pour sauvegarder tes combos.');
    router.push({ name: 'account', query: { redirect: route.fullPath } });
    return;
  }
  try {
    await api.post('/me/combos', { title: combo.value.title, prompt: combo.value.prompt, origin: 'ai', games: combo.value.games });
    saved.value = true;
    toast.show('Combo sauvegardé dans ta collection');
  } catch (e) {
    toast.show(e.message, 'error');
  }
}

onMounted(() => {
  api.get('/combo/rules').then((r) => (rules.value = r)).catch(() => {});
  if (prompt.value) generate();
});
</script>

<template>
  <section class="pt-12">
    <h1 class="font-display text-4xl font-bold sm:text-5xl">Combo IA</h1>
    <p class="mt-3 max-w-2xl text-mist">
      Décris le type de jeu, l'ambiance, un thème, une plateforme, un budget… Plus tu es précis, plus le trio te ressemble.
    </p>

    <form class="mt-8 max-w-3xl" @submit.prevent="generate">
      <label for="combo-prompt" class="sr-only">Ta description</label>
      <textarea
        id="combo-prompt"
        v-model="prompt"
        rows="3"
        maxlength="600"
        class="field resize-none text-base leading-relaxed"
        placeholder="Ex. : je veux un jeu de science-fiction avec de l'exploration spatiale, une ambiance mélancolique, jouable sur PS5"
        @keydown.enter.exact.prevent="generate"
      />
      <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
        <ul class="flex flex-wrap gap-2" aria-label="Exemples">
          <li v-for="i in ideas" :key="i.label">
            <button type="button" class="rounded-full border border-edge px-3 py-1 text-sm text-mist transition hover:border-cyan hover:text-cyan" @click="prompt = i.text">
              {{ i.label }}
            </button>
          </li>
        </ul>
        <button class="btn btn-primary" :disabled="prompt.trim().length < 5 || loading">
          <Icon name="combo" :size="18" /> {{ combo ? 'Nouveau combo' : 'Composer mon combo' }}
        </button>
      </div>
    </form>

    <!-- Les règles qui dirigent chaque combo -->
    <section v-if="rules" class="mt-6 max-w-3xl rounded-xl border border-edge bg-hull/50 p-4" aria-labelledby="rules-title">
      <button
        type="button"
        class="flex w-full items-center justify-between text-left"
        :aria-expanded="showRules"
        aria-controls="rules-body"
        @click="showRules = !showRules"
      >
        <h2 id="rules-title" class="font-display text-lg font-semibold text-ink">Les règles de GameCombo</h2>
        <span class="text-sm text-mist">{{ showRules ? 'Masquer' : 'Voir comment on choisit' }}</span>
      </button>
      <div v-show="showRules" id="rules-body" class="mt-4">
        <ol class="grid gap-3 sm:grid-cols-3">
          <li v-for="r in rules.main" :key="r.id" class="rounded-lg border border-violet/40 bg-violet/10 p-3">
            <p class="font-display text-sm font-semibold text-lilac">Règle {{ r.rank }} · {{ r.name }}</p>
            <p class="mt-1 text-sm text-ink/85">{{ r.description }}</p>
          </li>
        </ol>
        <p class="mt-4 text-sm font-semibold text-ink">Règles secondaires <span class="font-normal text-mist">(départagent les jeux)</span></p>
        <ul class="mt-2 flex flex-wrap gap-2">
          <li
            v-for="r in rules.secondary"
            :key="r.id"
            class="rounded-full border border-edge px-3 py-1 text-xs text-mist"
            :title="r.description"
          >
            {{ r.name }} · {{ Math.round(r.weight * 100) }} %
          </li>
        </ul>
      </div>
    </section>

    <!-- Chargement -->
    <div v-if="loading" class="mt-14" aria-live="polite">
      <p class="font-display text-lilac">{{ steps[step] }}</p>
      <div class="mt-6 grid gap-6 md:grid-cols-3">
        <div v-for="i in 3" :key="i" class="h-[36rem] animate-pulse rounded-2xl border border-edge bg-hull/60" :style="{ animationDelay: `${i * 150}ms` }" />
      </div>
    </div>

    <p v-if="error" class="mt-10 max-w-3xl rounded-lg border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-100" role="alert">{{ error }}</p>

    <!-- Résultat : les 3 cartes sont « distribuées » une par une -->
    <section v-if="combo" class="mt-14" aria-labelledby="combo-title">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="combo-title" class="font-display text-3xl font-bold text-ink">{{ combo.title }}</h2>
          <p class="mt-1 text-sm text-mist">Pour : « {{ combo.prompt }} »</p>
          <ul v-if="combo.constraints?.length" class="mt-3 flex flex-wrap items-center gap-2" aria-label="Contraintes respectées (règle 1)">
            <li class="text-xs font-semibold uppercase tracking-wide text-lilac">Règle 1 respectée :</li>
            <li v-for="c in combo.constraints" :key="c" class="rounded-full border border-violet/50 bg-violet/10 px-3 py-0.5 text-xs text-ink">✓ {{ c }}</li>
          </ul>
          <p v-if="combo.partial" class="mt-2 text-sm text-lilac">
            Seulement {{ combo.games.length }} jeu{{ combo.games.length > 1 ? 'x' : '' }} respecte{{ combo.games.length > 1 ? 'nt' : '' }} tous tes critères. Retire un critère pour élargir la recherche.
          </p>
          <p v-if="combo.aiFallback" class="mt-2 text-sm text-lilac">
            L'IA était surchargée : ce combo a été choisi avec nos filtres. Clique sur « Relancer » dans une minute pour avoir l'avis de l'IA.
          </p>
        </div>
        <div class="flex gap-2">
          <button class="btn btn-ghost" @click="generate"><Icon name="refresh" :size="16" /> Relancer</button>
          <button class="btn btn-primary" :disabled="saved" @click="save">
            <Icon name="save" :size="16" /> {{ saved ? 'Combo sauvegardé' : 'Sauvegarder le combo' }}
          </button>
        </div>
      </div>

      <div class="deal relative mt-8 grid gap-6 md:grid-cols-3">
        <div v-for="(g, i) in combo.games" :key="g.uid" class="deal-card" :style="{ '--i': i }">
          <GameCard :game="g" :reason="g.reason" />
          <p v-if="g.match" class="mt-2 px-1 text-xs text-mist">
            Score {{ g.match.score }}/100 · pertinence {{ g.match.pertinence }} %
            <span v-if="combo.embeddings === 'local'">(calcul simplifié)</span>
          </p>
        </div>
      </div>
    </section>
  </section>
</template>

<style scoped>
/* Faisceau BlueViolet sous le trio */
.deal::after {
  content: '';
  position: absolute;
  inset: auto 5% -2.5rem;
  height: 5rem;
  background: radial-gradient(closest-side, rgb(138 43 226 / 0.55), transparent);
  filter: blur(18px);
  z-index: -1;
}
.deal-card {
  animation: deal 0.6s cubic-bezier(0.2, 0.9, 0.25, 1.15) both;
  animation-delay: calc(var(--i) * 140ms);
}
@keyframes deal {
  from {
    opacity: 0;
    transform: translateY(40px) rotate(calc((var(--i) - 1) * 4deg)) scale(0.94);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>
