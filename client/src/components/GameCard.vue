<script setup>
/**
 * Carte jeu — ordre imposé par la maquette :
 * nom → jaquette → note → prix → description → où le trouver (boutiques + plateformes)
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Icon from './Icon.vue';
import { fetchPrices } from '../lib/api.js';
import { formatMoney, formatYear, pegiColor, PLATFORM_LABEL } from '../lib/format.js';
import { useWishlist } from '../stores/wishlist.js';
import { useRegion } from '../stores/region.js';
import { useToast } from '../stores/toast.js';

const props = defineProps({
  game: { type: Object, required: true },
  reason: { type: String, default: '' },
});

const wishlist = useWishlist();
const toast = useToast();
const root = ref(null);
const expanded = ref(false);

/* ── Prix : demandés quand la carte devient visible, dans la devise choisie ── */
const region = useRegion();
const prices = ref(null);
const priceState = ref(props.game.isFree ? 'free' : 'idle'); // idle → loading → done
let observer;
let visible = false;

async function loadPrices() {
  if (props.game.isFree) return;
  const code = region.code;
  priceState.value = 'loading';
  const data = await fetchPrices(props.game, code);
  if (code !== region.code) return; // la région a changé entre-temps
  prices.value = data;
  priceState.value = 'done';
}

onMounted(() => {
  if (priceState.value !== 'idle') return;
  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        visible = true;
        observer.disconnect();
        loadPrices();
      }
    },
    { rootMargin: '200px' },
  );
  observer.observe(root.value);
});
onBeforeUnmount(() => observer?.disconnect());
watch(() => region.code, () => visible && loadPrices());

/* ── Note sur 5 étoiles (IGDB note sur 100) ── */
const stars = computed(() => (props.game.rating == null ? null : Math.round(props.game.rating / 20 * 2) / 2));

const lowest = computed(() => prices.value?.lowest || null);
const currency = computed(() => prices.value?.currency || region.current.currency);

/* ── Où le trouver : boutiques avec prix, puis liens officiels (PS Store…) ── */
const stores = computed(() => {
  if (props.game.isFree || !prices.value) return props.game.stores || [];
  return prices.value.offers.slice(0, 6).map((o) => ({
    name: o.store,
    url: o.url,
    platform: PLATFORM_LABEL[o.platform],
    price: o.price,
  }));
});

const inWishlist = computed(() => wishlist.has(props.game.uid));
async function toggleWishlist() {
  try {
    const adding = !inWishlist.value;
    await wishlist.toggle({ ...props.game });
    toast.show(adding ? `${props.game.name} ajouté à ta wishlist` : `${props.game.name} retiré de ta wishlist`);
  } catch (e) {
    toast.show(e.message, 'error');
  }
}
</script>

<template>
  <article ref="root" class="card group flex h-full flex-col rounded-2xl border border-edge bg-hull/80 p-4">
    <!-- 1. Nom -->
    <header class="mb-3 flex items-start justify-between gap-3">
      <h3 class="font-display text-lg font-semibold leading-snug text-ink">
        {{ game.name }}
        <span v-if="game.releaseDate" class="ml-1 text-sm font-medium text-mist">{{ formatYear(game.releaseDate) }}</span>
      </h3>
      <button
        class="icon-btn -mr-1 -mt-1 shrink-0"
        :class="{ 'text-lilac': inWishlist }"
        :aria-pressed="inWishlist"
        :aria-label="inWishlist ? `Retirer ${game.name} de la wishlist` : `Ajouter ${game.name} à la wishlist`"
        @click="toggleWishlist"
      >
        <Icon name="heart" :size="22" :class="{ 'fill-current': inWishlist }" />
      </button>
    </header>

    <!-- 2. Jaquette -->
    <div class="relative overflow-hidden rounded-xl bg-abyss" :class="game.source === 'f2g' ? 'aspect-[365/206]' : 'aspect-[3/4]'">
      <img
        v-if="game.cover"
        :src="game.cover"
        :alt="`Jaquette de ${game.name}`"
        loading="lazy"
        class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
      />
      <div v-else class="grid h-full place-items-center text-mist">Pas de jaquette</div>
      <span
        v-if="game.pegi"
        class="absolute left-2 top-2 rounded-md px-1.5 py-0.5 font-display text-xs font-bold text-white shadow"
        :style="{ background: pegiColor(game.pegi) }"
        :title="`Classification PEGI ${game.pegi}`"
      >PEGI {{ game.pegi }}</span>
    </div>

    <!-- Raison IA (combo uniquement) -->
    <p v-if="reason" class="mt-3 rounded-lg border-l-2 border-violet bg-violet/10 px-3 py-2 text-sm text-ink/90">
      {{ reason }}
    </p>

    <!-- 3. Note -->
    <div class="mt-3 flex items-center gap-2 text-sm">
      <template v-if="stars != null">
        <span class="flex text-lilac" :aria-label="`Note : ${game.rating} sur 100`">
          <span v-for="i in 5" :key="i" class="relative">
            <Icon name="star" :size="16" class="opacity-30" />
            <span v-if="stars >= i - 0.5" class="absolute inset-0 overflow-hidden" :style="{ width: stars >= i ? '100%' : '50%' }">
              <Icon name="star" :size="16" class="fill-current" />
            </span>
          </span>
        </span>
        <span class="font-display font-semibold text-ink">{{ game.rating }}<span class="text-mist">/100</span></span>
      </template>
      <span v-else class="text-mist">Pas encore noté</span>
    </div>

    <!-- 4. Prix -->
    <div class="mt-2 min-h-7 text-sm" aria-live="polite">
      <span v-if="priceState === 'free'" class="font-display text-lg font-semibold text-cyan">Gratuit</span>
      <span v-else-if="priceState !== 'done'" class="inline-block h-5 w-28 animate-pulse rounded bg-edge" />
      <template v-else-if="lowest">
        <span class="font-display text-lg font-semibold text-ink">{{ formatMoney(lowest.price, currency) }}</span>
        <span v-if="lowest.cut > 0" class="ml-2 rounded bg-violet/25 px-1.5 py-0.5 text-xs font-semibold text-lilac">-{{ lowest.cut }} %</span>
        <span class="ml-1 text-mist">sur {{ lowest.store }} ({{ PLATFORM_LABEL[lowest.platform] }})</span>
      </template>
      <span v-else-if="stores.length" class="text-mist">Prix à voir sur la boutique</span>
      <span v-else class="text-mist">Prix non disponible dans ta région</span>
    </div>

    <!-- 5. Description -->
    <div v-if="game.summary" class="mt-3 text-sm leading-relaxed text-mist">
      <p :class="{ 'line-clamp-4': !expanded }">{{ game.summary }}</p>
      <button v-if="game.summary.length > 220" class="mt-1 text-lilac hover:text-cyan" @click="expanded = !expanded">
        {{ expanded ? 'Réduire' : 'Lire la suite' }}
      </button>
    </div>

    <!-- 6. Où le trouver -->
    <footer class="mt-auto pt-4">
      <h4 class="mb-2 text-xs font-semibold text-mist">Où le trouver</h4>
      <ul v-if="stores.length" class="flex flex-wrap gap-1.5">
        <li v-for="s in stores" :key="`${s.platform}-${s.name}`">
          <a :href="s.url" target="_blank" rel="noopener sponsored" class="store-chip">
            <span v-if="s.platform" class="text-lilac">{{ s.platform }}</span>
            {{ s.name }}
            <span v-if="s.price != null" class="font-semibold">{{ formatMoney(s.price, currency) }}</span>
            <span v-else-if="s.platform" class="text-mist">voir le prix</span>
            <Icon name="external" :size="12" />
          </a>
        </li>
      </ul>
      <p v-else class="text-xs text-mist">Aucune boutique référencée</p>

      <ul v-if="game.platforms?.length" class="mt-3 flex flex-wrap gap-1" aria-label="Plateformes">
        <li v-for="p in game.platforms.slice(0, 7)" :key="p" class="rounded border border-edge px-1.5 py-0.5 text-[11px] text-mist">{{ p }}</li>
        <li v-if="game.platforms.length > 7" class="px-1 text-[11px] text-mist">+{{ game.platforms.length - 7 }}</li>
      </ul>
      <slot name="actions" />
    </footer>
  </article>
</template>

<style scoped>
.card {
  position: relative;
  transition: border-color 0.2s, box-shadow 0.2s;
}
/* Reflet BlueViolet sur l'arête supérieure */
.card::before {
  content: '';
  position: absolute;
  inset: 0 18% auto;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--color-violet), transparent);
}
.card:hover {
  border-color: rgb(0 255 255 / 0.45);
  box-shadow: 0 0 0 1px rgb(0 255 255 / 0.15), 0 20px 40px -24px rgb(138 43 226 / 0.7);
}
.store-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 1px solid var(--color-edge);
  border-radius: 999px;
  padding: 0.25rem 0.6rem;
  font-size: 0.75rem;
  color: var(--color-ink);
  transition: color 0.15s, border-color 0.15s;
}
.store-chip:hover,
.store-chip:focus-visible {
  color: var(--color-cyan);
  border-color: var(--color-cyan);
}
</style>
