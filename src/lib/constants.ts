// Identité du produit : seule source du nom et de l'accroche.
// Aussi lue par vite.config.ts pour index.html et le manifest PWA.
export const APP_NAME = 'ETAL';
export const APP_TAGLINE = 'Ta boutique, bien tenue.';
export const APP_TITLE = `${APP_NAME} — Gestion de boutique`;
export const APP_DESCRIPTION = 'Caisse et gestion pour boutiques et épiceries de quartier au Sénégal.';

// Envoyée au serveur pour savoir quand plus aucune ancienne app n'est utilisée.
export const APP_VERSION = '1.1.0';

/** Même durée que le serveur (App\Support\AdminAccess), qui applique la règle. */
export const ADMIN_IDLE_MS = 15 * 60 * 1000;

export const NAV_ITEMS = [
  { key: 'sale', label: 'Vente', path: '/', icon: 'ShoppingCart' },
  { key: 'stock', label: 'Stock', path: '/stock', icon: 'Package' },
  { key: 'cash', label: 'Caisse', path: '/caisse', icon: 'Wallet' },
  { key: 'credit', label: 'Crédits', path: '/credits', icon: 'HandCoins' },
  { key: 'history', label: 'Historique', path: '/historique', icon: 'History' },
] as const;
