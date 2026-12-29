import { expect, test } from 'vitest';
import type { Order } from '../types';
import { salesSummary } from './sales';

const order = (total: number, canceled_at: string | null = null) => ({ total, canceled_at }) as Order;

test('une vente annulée reste dans la liste mais ne compte pas', () => {
  expect(salesSummary([order(900), order(675, '2026-12-29T10:00:00Z'), order(100)])).toEqual({ total: 1000, count: 2, canceled: 1 });
});

test('une vente reçue d\'un serveur sans annulation compte', () => {
  expect(salesSummary([{ total: 900 } as Order])).toEqual({ total: 900, count: 1, canceled: 0 });
});
