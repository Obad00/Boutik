import { describe, expect, it } from 'vitest';
import { formatQuantity, parseQuantity, unitLabel } from './quantity';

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

describe('parseQuantity', () => {
  it.each([['1,5', 1.5], ['1.5', 1.5], ['0,257', 0.26], [' 12 ', 12], ['', null], ['0', null], ['-2', null], ['abc', null], ['1,2,3', null]])(
    'kg : « %s » → %s', (text, expected) => expect(parseQuantity(text, 'kg')).toBe(expected),
  );

  it('refuse une demi-pièce', () => {
    expect(parseQuantity('1,5', 'piece')).toBeNull();
    expect(parseQuantity('2', 'piece')).toBe(2);
  });
});
