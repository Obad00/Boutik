import { create } from 'zustand';
import type { CartLine, Product } from '../types';
import { cartTotal } from '../lib/money';
import { roundQuantity } from '../lib/quantity';
import { readData, writeData } from '../services/phoneData';

interface CartState {
  shopId: string | null;
  /** Reprend le panier gardé sur ce téléphone pour cette boutique. */
  open: (shopId: string) => void;
  lines: CartLine[];
  addProduct: (product: Product, quantity?: number) => void;
  incrementLine: (product_id: string, step?: number) => void;
  decrementLine: (product_id: string, step?: number) => void;
  setQuantity: (product_id: string, quantity: number) => void;
  removeLine: (product_id: string) => void;
  applyPrices: (changes: { product_id: string; new_price: number }[]) => void;
  clear: () => void;
  total: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  shopId: null,
  lines: [],

  open: (shopId) => {
    if (get().shopId !== shopId) set({ shopId, lines: readData<CartLine[]>('cart', shopId, []) });
  },

  addProduct: (product, quantity = 1) => {
    set((state) => {
      const existing = state.lines.find((l) => l.product_id === product.id);
      if (existing) {
        const newQty = Math.min(roundQuantity(existing.quantity + quantity), product.stock_quantity);
        return {
          lines: state.lines.map((l) => (l.product_id === product.id ? { ...l, quantity: newQty, stock_available: product.stock_quantity } : l)),
        };
      }
      const qty = Math.min(quantity, product.stock_quantity);
      if (qty <= 0) return state;
      const line: CartLine = {
        product_id: product.id,
        product_name: product.name,
        unit_price: product.price_sell,
        quantity: qty,
        unit: product.unit,
        stock_available: product.stock_quantity,
      };
      return { lines: [...state.lines, line] };
    });
  },

  incrementLine: (product_id, step = 1) => {
    set((state) => ({
      lines: state.lines.map((l) =>
        l.product_id === product_id ? { ...l, quantity: Math.min(roundQuantity(l.quantity + step), l.stock_available) } : l
      ),
    }));
  },

  decrementLine: (product_id, step = 1) => {
    set((state) => ({
      lines: state.lines
        .map((l) => (l.product_id === product_id ? { ...l, quantity: roundQuantity(l.quantity - step) } : l))
        .filter((l) => l.quantity > 0),
    }));
  },

  setQuantity: (product_id, quantity) => {
    set((state) => ({
      lines: state.lines
        .map((l) => (l.product_id === product_id ? { ...l, quantity: Math.min(Math.max(quantity, 0), l.stock_available) } : l))
        .filter((l) => l.quantity > 0),
    }));
  },

  removeLine: (product_id) => {
    set((state) => ({ lines: state.lines.filter((l) => l.product_id !== product_id) }));
  },

  applyPrices: (changes) => {
    set((state) => ({
      lines: state.lines.map((l) => {
        const change = changes.find((c) => c.product_id === l.product_id);
        return change ? { ...l, unit_price: change.new_price } : l;
      }),
    }));
  },

  clear: () => set({ lines: [] }),

  total: () => cartTotal(get().lines),
}));

useCartStore.subscribe((state, previous) => {
  if (state.shopId && state.shopId === previous.shopId && state.lines !== previous.lines) writeData('cart', state.shopId, state.lines);
});
