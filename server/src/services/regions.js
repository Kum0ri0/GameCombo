/**
 * Régions de prix proposées dans le sélecteur du site.
 * Chaque boutique vend dans la monnaie du pays : on demande donc les prix du pays choisi
 * (et pas un prix en dollars converti), pour afficher le vrai prix payé.
 */
export const REGIONS = {
  FR: { label: 'France', currency: 'EUR', locale: 'fr-FR', nintendoLang: 'fr' },
  BE: { label: 'Belgique', currency: 'EUR', locale: 'fr-BE', nintendoLang: 'fr' },
  DE: { label: 'Allemagne', currency: 'EUR', locale: 'de-DE', nintendoLang: 'de' },
  CH: { label: 'Suisse', currency: 'CHF', locale: 'fr-CH', nintendoLang: 'fr' },
  GB: { label: 'Royaume-Uni', currency: 'GBP', locale: 'en-GB', nintendoLang: 'en' },
  US: { label: 'États-Unis', currency: 'USD', locale: 'en-US', nintendoLang: null }, // eShop US : pas d'API publique simple
  CA: { label: 'Canada', currency: 'CAD', locale: 'fr-CA', nintendoLang: null },
};

export const DEFAULT_REGION = 'FR';

export const getRegion = (code) => {
  const key = String(code || '').toUpperCase();
  return REGIONS[key] ? { code: key, ...REGIONS[key] } : { code: DEFAULT_REGION, ...REGIONS[DEFAULT_REGION] };
};

/**
 * Normalise un titre pour comparer « The Witcher® 3: Wild Hunt » et « the witcher 3 wild hunt ».
 * Sert à refuser un prix qui appartiendrait à un autre jeu (DLC, suite, bundle…).
 */
const EDITION_SUFFIXES = [
  'standard edition', 'edition standard', 'standardedition', 'nintendo switch edition',
  'for nintendo switch', 'pour nintendo switch', 'xbox series x s', 'xbox one', 'pc',
];

export function normalizeTitle(t) {
  let s = String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[™®©]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  for (const suffix of EDITION_SUFFIXES) {
    if (s.endsWith(` ${suffix}`)) s = s.slice(0, -suffix.length - 1).trim();
  }
  return s;
}

export const sameTitle = (a, b) => {
  const x = normalizeTitle(a);
  return x.length > 0 && x === normalizeTitle(b);
};
