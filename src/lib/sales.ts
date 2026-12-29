import type { Order } from '../types';

/** Une vente annulée reste visible, mais ne compte dans aucun total. */
export function salesSummary(orders: Order[]): { total: number; count: number; canceled: number } {
  const counted = orders.filter((o) => !o.canceled_at);
  return {
    total: counted.reduce((sum, o) => sum + o.total, 0),
    count: counted.length,
    canceled: orders.length - counted.length,
  };
}
