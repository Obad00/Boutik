import { describe, expect, it } from 'vitest';
import { formatQuantity, unitLabel } from './quantity';

describe('quantités affichées', () => {
  it('écrit les décimales à la française, sans zéro inutile', () => {
    expect(formatQuantity(2)).toBe('2');
    expect(formatQuantity(1.5)).toBe('1,5');
    expect(formatQuantity(0.25)).toBe('0,25');
  });

  it('accorde les unités, sauf kg', () => {
    expect(unitLabel('piece', 1)).toBe('pièce');
    expect(unitLabel('piece', 1.5)).toBe('pièce');
    expect(unitLabel('boite', 2)).toBe('boîtes');
    expect(unitLabel('kg', 120)).toBe('kg');
  });
});
