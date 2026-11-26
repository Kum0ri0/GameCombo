/**
 * Région de prix choisie par l'utilisateur (pays + devise), gardée dans le navigateur.
 * Les boutiques vendent dans la monnaie du pays : choisir « Suisse » affiche les vrais prix en CHF.
 */
import { defineStore } from 'pinia';

const KEY = 'gc_region';

export const REGIONS = [
  { code: 'FR', label: 'France', currency: 'EUR', symbol: '€' },
  { code: 'BE', label: 'Belgique', currency: 'EUR', symbol: '€' },
  { code: 'DE', label: 'Allemagne', currency: 'EUR', symbol: '€' },
  { code: 'CH', label: 'Suisse', currency: 'CHF', symbol: 'CHF' },
  { code: 'GB', label: 'Royaume-Uni', currency: 'GBP', symbol: '£' },
  { code: 'US', label: 'États-Unis', currency: 'USD', symbol: '$' },
  { code: 'CA', label: 'Canada', currency: 'CAD', symbol: '$ CA' },
];

function guess() {
  try {
    const saved = localStorage.getItem(KEY);
    if (REGIONS.some((r) => r.code === saved)) return saved;
  } catch {
    /* stockage indisponible */
  }
  const country = (navigator.language || '').split('-')[1]?.toUpperCase();
  return REGIONS.some((r) => r.code === country) ? country : 'FR';
}

export const useRegion = defineStore('region', {
  state: () => ({ code: guess() }),
  getters: {
    current: (s) => REGIONS.find((r) => r.code === s.code),
  },
  actions: {
    set(code) {
      if (!REGIONS.some((r) => r.code === code)) return;
      this.code = code;
      try {
        localStorage.setItem(KEY, code);
      } catch {
        /* le choix vaut pour la visite */
      }
    },
  },
});
