<script setup>
/**
 * Ma collection : wishlist + atelier pour composer son propre combo + combos sauvegardés.
 */
import { computed, ref, watch } from 'vue';
import GameCard from '../components/GameCard.vue';
import Icon from '../components/Icon.vue';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/format.js';
import { useAuth } from '../stores/auth.js';
import { useWishlist } from '../stores/wishlist.js';
import { useToast } from '../stores/toast.js';

const auth = useAuth();
const wishlist = useWishlist();
const toast = useToast();

/* ── Atelier de combo (brouillon gardé dans le navigateur) ── */
const DRAFT_KEY = 'gc_draft';
const slots = ref([null, null, null]);
const title = ref('');
try {
  const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
  if (d) {
    slots.value = d.slots;
    title.value = d.title;
  }
} catch {
  /* pas de brouillon */
}
watch([slots, title], () => {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ slots: slots.value, title: title.value }));
  } catch {
    /* stockage indisponible */
  }
}, { deep: true });

const inDraft = (uid) => slots.value.some((s) => s?.uid === uid);
const filled = computed(() => slots.value.filter(Boolean));

function addToDraft(game) {
  const i = slots.value.findIndex((s) => !s);
  if (i === -1) return toast.show('Ton combo est déjà complet : retire un jeu d’abord.');
  const { price, reason, ...g } = game;
  slots.value[i] = g;
}
const removeFromDraft = (i) => (slots.value[i] = null);

async function saveDraft() {
  if (!auth.isLogged) return toast.show('Connecte-toi depuis l’onglet Compte pour sauvegarder.');
  try {
    await api.post('/me/combos', { title: title.value.trim() || 'Mon combo', origin: 'custom', games: filled.value });
    toast.show('Combo sauvegardé');
    slots.value = [null, null, null];
    title.value = '';
    loadCombos();
  } catch (e) {
    toast.show(e.message, 'error');
  }
}

/* ── Combos sauvegardés ── */
const combos = ref([]);
async function loadCombos() {
  if (!auth.isLogged) return (combos.value = []);
  try {
    combos.value = (await api.get('/me/combos')).combos;
  } catch {
    combos.value = [];
  }
}
async function deleteCombo(c) {
  if (!confirm(`Supprimer le combo « ${c.title} » ?`)) return;
  await api.del(`/me/combos/${c.id}`);
  combos.value = combos.value.filter((x) => x.id !== c.id);
}
watch(() => auth.user, loadCombos, { immediate: true });
</script>

<template>
  <section class="pt-12">
    <h1 class="font-display text-4xl font-bold sm:text-5xl">Ma collection</h1>
    <p v-if="!auth.isLogged" class="mt-3 max-w-2xl text-mist">
      Ta wishlist est gardée dans ce navigateur.
      <RouterLink to="/compte" class="text-lilac hover:text-cyan">Connecte-toi</RouterLink>
      pour la retrouver partout et sauvegarder tes combos.
    </p>

    <!-- Atelier : composer son combo -->
    <section class="workshop mt-10 rounded-3xl border border-edge p-5 sm:p-7" aria-labelledby="ws-title">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="ws-title" class="section-title">Composer mon combo</h2>
          <p class="mt-1 text-sm text-mist">Choisis jusqu'à 3 jeux dans ta wishlist avec « Ajouter au combo ».</p>
        </div>
        <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <label for="draft-title" class="sr-only">Nom du combo</label>
          <input id="draft-title" v-model="title" class="field sm:w-64" maxlength="80" placeholder="Nom du combo" />
          <button class="btn btn-primary" :disabled="!filled.length" @click="saveDraft">
            <Icon name="save" :size="16" /> Sauvegarder
          </button>
        </div>
      </div>

      <ol class="mt-6 grid gap-4 sm:grid-cols-3">
        <li v-for="(s, i) in slots" :key="i" class="slot" :class="{ 'is-filled': s }">
          <template v-if="s">
            <img v-if="s.cover" :src="s.cover" :alt="`Jaquette de ${s.name}`" class="h-24 w-[4.5rem] shrink-0 rounded-md object-cover" />
            <div class="min-w-0 flex-1">
              <p class="truncate font-display font-semibold text-ink">{{ s.name }}</p>
              <p class="text-xs text-mist">{{ s.rating != null ? `${s.rating}/100` : s.isFree ? 'Gratuit' : '' }}</p>
            </div>
            <button class="icon-btn" :aria-label="`Retirer ${s.name} du combo`" @click="removeFromDraft(i)"><Icon name="close" :size="18" /></button>
          </template>
          <span v-else class="text-sm text-mist">Emplacement {{ i + 1 }} libre</span>
        </li>
      </ol>
    </section>

    <!-- Wishlist -->
    <section class="mt-16" aria-labelledby="wl-title">
      <h2 id="wl-title" class="section-title">Ma wishlist <span class="text-mist">({{ wishlist.count }})</span></h2>
      <p v-if="wishlist.error" class="mt-4 text-sm text-red-300">{{ wishlist.error }}</p>

      <div v-if="!wishlist.count && !wishlist.loading" class="mt-6 max-w-lg rounded-2xl border border-dashed border-edge p-6">
        <p class="text-ink">Ta wishlist est vide.</p>
        <p class="mt-1 text-sm text-mist">Clique sur le cœur d'une carte pour garder un jeu ici.</p>
        <div class="mt-4 flex gap-2">
          <RouterLink to="/" class="btn btn-ghost">Voir les tendances</RouterLink>
          <RouterLink to="/combo" class="btn btn-primary">Composer un combo IA</RouterLink>
        </div>
      </div>

      <div class="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <GameCard v-for="g in wishlist.games" :key="g.uid" :game="g">
          <template #actions>
            <button
              class="btn btn-ghost mt-4 w-full"
              :disabled="inDraft(g.uid) || filled.length >= 3"
              @click="addToDraft(g)"
            >
              <Icon name="plus" :size="16" /> {{ inDraft(g.uid) ? 'Dans ton combo' : 'Ajouter au combo' }}
            </button>
          </template>
        </GameCard>
      </div>
    </section>

    <!-- Combos sauvegardés -->
    <section v-if="auth.isLogged" class="mt-16" aria-labelledby="saved-title">
      <h2 id="saved-title" class="section-title">Mes combos</h2>
      <p v-if="!combos.length" class="mt-3 text-sm text-mist">Aucun combo sauvegardé pour l'instant.</p>
      <ul class="mt-6 grid gap-4 lg:grid-cols-2">
        <li v-for="c in combos" :key="c.id" class="rounded-2xl border border-edge bg-hull/70 p-5">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="font-display text-lg font-semibold">{{ c.title }}</h3>
              <p class="text-xs text-mist">
                {{ c.origin === 'ai' ? 'Généré par l’IA' : 'Composé à la main' }}, le {{ formatDate(c.createdAt) }}
              </p>
              <p v-if="c.prompt" class="mt-1 text-sm text-mist">« {{ c.prompt }} »</p>
            </div>
            <button class="icon-btn" :aria-label="`Supprimer ${c.title}`" @click="deleteCombo(c)"><Icon name="trash" :size="18" /></button>
          </div>
          <ul class="mt-4 grid grid-cols-3 gap-3">
            <li v-for="g in c.games" :key="g.uid">
              <img v-if="g.cover" :src="g.cover" :alt="`Jaquette de ${g.name}`" class="aspect-[3/4] w-full rounded-lg object-cover" loading="lazy" />
              <p class="mt-1.5 truncate text-sm text-ink">{{ g.name }}</p>
            </li>
          </ul>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.workshop {
  background:
    radial-gradient(30rem 12rem at 100% 0%, rgb(138 43 226 / 0.2), transparent 70%),
    var(--color-hull);
}
.slot {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-height: 7.5rem;
  border: 1px dashed var(--color-edge);
  border-radius: 1rem;
  padding: 0.75rem;
  justify-content: center;
}
.slot.is-filled {
  justify-content: flex-start;
  border-style: solid;
  border-color: rgb(138 43 226 / 0.6);
  background: rgb(138 43 226 / 0.08);
}
</style>
