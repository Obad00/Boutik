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
