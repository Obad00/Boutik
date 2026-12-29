import { create } from 'zustand';
import type { Order } from '../types';
import { ordersService } from '../services/client';
import { usePendingStore } from './pendingStore';
import type { CreateOrderInput } from '../services/interfaces';

interface OrdersState {
  orders: Order[];
  isLoading: boolean;
  lastOrder: Order | null;
  fetchAll: (shop_id: string) => Promise<void>;
  createOrder: (shop_id: string, input: CreateOrderInput) => Promise<Order>;
  cancelOrder: (shop_id: string, order_id: string, reason: string) => Promise<void>;
}

export const useOrdersStore = create<OrdersState>((set, get) => ({
  orders: [],
  isLoading: false,
  lastOrder: null,

  fetchAll: async (shop_id) => {
    set({ isLoading: true });
    const orders = await ordersService.list(shop_id);
    set({ orders, isLoading: false });
  },

  createOrder: async (shop_id, input) => {
    const order = await usePendingStore.getState().sendOnce('sale', input, (sale, id) => ordersService.create(shop_id, sale, id));
    set({ lastOrder: order });
    // La vente est enregistrée : le ticket n'attend pas l'actualisation, et son échec ne change rien.
    void get().fetchAll(shop_id).catch(() => set({ isLoading: false }));
    return order;
  },

  cancelOrder: async (shop_id, order_id, reason) => {
    try {
      await usePendingStore.getState().sendOnce(`cancel:${order_id}`, { reason }, (p, id) => ordersService.cancel(shop_id, order_id, p.reason, id));
    } finally {
      // Même refusée : un autre téléphone l'a peut-être déjà annulée. Une actualisation ratée ne change rien.
      await get().fetchAll(shop_id).catch(() => set({ isLoading: false }));
    }
  },
}));
