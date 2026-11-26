/**
 * Consentement cookies (bandeau du footer).
 * GameCombo n'utilise aujourd'hui que des traceurs nécessaires (session, wishlist locale).
 * La catégorie « mesure d'audience » est prévue pour le jour où tu ajoutes un outil de statistiques :
 * ne charge cet outil que si consent.analytics === true.
 */
import { reactive, ref } from 'vue';

const KEY = 'gc_consent';
const VERSION = 1;

function read() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY));
    return c?.version === VERSION ? c : null;
  } catch {
    return null;
  }
}

const saved = read();
const consent = reactive({ analytics: saved?.analytics ?? false, decided: !!saved });
const open = ref(!saved);

function save(analytics) {
  consent.analytics = analytics;
  consent.decided = true;
  open.value = false;
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, analytics, date: new Date().toISOString() }));
  } catch {
    /* stockage indisponible : le choix vaut pour la visite */
  }
}

export function useCookieConsent() {
  return {
    consent,
    open,
    acceptAll: () => save(true),
    rejectAll: () => save(false),
    save,
    reopen: () => (open.value = true),
  };
}
