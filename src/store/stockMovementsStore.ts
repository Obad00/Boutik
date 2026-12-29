import { create } from 'zustand';
import type { StockMovement } from '../types';
import { stockMovementsService } from '../services/client';
import { usePendingStore } from './pendingStore';

interface StockMovementsState {
  movements: StockMovement[];
  isLoading: boolean;
  fetchAll: (shop_id: string) => Promise<void>;
  restock: (shop_id: string, product_id: string, product_name: string, quantity: number) => Promise<void>;
}

export const useStockMovementsStore = create<StockMovementsState>((set, get) => ({
  movements: [],
  isLoading: false,

  fetchAll: async (shop_id) => {
    set({ isLoading: true });
    const movements = await stockMovementsService.list(shop_id);
    set({ movements, isLoading: false });
  },

  restock: async (shop_id, product_id, product_name, quantity) => {
    // Un seul appel : il ajoute la quantité au stock et trace le mouvement.
    await usePendingStore.getState().sendOnce(`restock:${product_id}`, { quantity }, (p, id) =>
      stockMovementsService.record(shop_id, product_id, product_name, 'in', p.quantity, 'Réapprovisionnement', id));
    // Déjà enregistré : une actualisation ratée ne doit pas le faire recommencer.
    await get().fetchAll(shop_id).catch(() => set({ isLoading: false }));
  },
}));
