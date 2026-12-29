import { UNIT_LABELS, type ProductUnit } from '../types';

/** Quantité lisible, décimales comprises : 2 → « 2 », 1.5 → « 1,5 ». N'arrondit que l'affichage. */
export function formatQuantity(quantity: number): string {
  return quantity.toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

/** « pièce » ou « pièces » : en français, le pluriel commence à 2. */
export function unitLabel(unit: ProductUnit, quantity = 1): string {
  const label = UNIT_LABELS[unit] ?? unit;
  return unit === 'kg' || Math.abs(quantity) < 2 ? label : `${label}s`;
}

/** Au kilo et au litre seulement : une demi-pièce ne se vend pas. */
export function allowsDecimals(unit: ProductUnit): boolean {
  return unit === 'kg' || unit === 'litre';
}

/** Deux décimales, comme la base : évite aussi 0,1 + 0,2 = 0,30000000000000004. */
export function roundQuantity(quantity: number): number {
  return Math.round(quantity * 100) / 100;
}

/** Quantité tapée, avec une virgule ou un point. null si elle n'est pas utilisable. */
export function parseQuantity(text: string, unit: ProductUnit): number | null {
  const clean = text.trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(clean)) return null;
  const quantity = roundQuantity(Number(clean));
  if (quantity <= 0 || (!allowsDecimals(unit) && !Number.isInteger(quantity))) return null;
  return quantity;
}

/** Pour l'imprimante : pas d'espace insécable, qu'elle ne sait pas écrire. */
export function printQuantity(quantity: number): string {
  return formatQuantity(quantity).replace(/\s/g, ' ');
}
