import { describe, expect, it } from 'vitest';
import { cartTotal, lineTotal } from './money';

describe('arrondi au franc par ligne', () => {
  // Mêmes cas que le serveur (tests/Feature/ReliableSalesTest.php) : les deux doivent rester d'accord.
  it.each([[350, 0.35, 123], [450, 120.25, 54113], [50, 0.01, 1], [45, 0.01, 0], [1250000, 3, 3750000], [99.5, 1, 100], [1.15, 100, 115]])(
    '%d × %d = %d', (price, quantity, expected) => expect(lineTotal(price, quantity)).toBe(expected),
  );

  it('le total est la somme des lignes arrondies', () => {
    expect(cartTotal([{ unit_price: 450, quantity: 1.25 }, { unit_price: 333, quantity: 0.5 }])).toBe(730);
  });
});
