const formatters = new Map();

/** 7.49, 'EUR' → « 7,49 € » · 'CHF' → « 7,49 CHF » · 'GBP' → « 7,49 £ » */
export function formatMoney(amount, currency = 'EUR') {
  if (amount === 0) return 'Gratuit';
  if (!formatters.has(currency)) {
    formatters.set(currency, new Intl.NumberFormat('fr-FR', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }));
  }
  return formatters.get(currency).format(amount);
}

export const PLATFORM_LABEL = { pc: 'PC', playstation: 'PlayStation', xbox: 'Xbox', switch: 'Switch' };

export const formatYear = (iso) => (iso ? iso.slice(0, 4) : '');

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

/** Couleur PEGI officielle : vert (3, 7), orange (12, 16), rouge (18). */
export const pegiColor = (p) => (p >= 18 ? '#e3001b' : p >= 12 ? '#f39200' : '#5ea91f');
