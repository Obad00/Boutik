import { create } from 'zustand';
import type { ShopSecurity } from '../types';
import { securityService } from '../services/client';
import { errorMessage } from '../services/errors';

interface SecurityState {
  security: ShopSecurity | null;
  error: string | null;
  /** À l'ouverture d'un écran : n'affiche jamais les données d'une session précédente. */
  open: () => Promise<void>;
  fetch: () => Promise<void>;
  changeSecret: (current: string, next: string) => Promise<void>;
  disconnectPhone: (id: number) => Promise<void>;
  disconnectOtherPhones: () => Promise<void>;
}

export const useSecurityStore = create<SecurityState>((set, get) => ({
  security: null,
  error: null,

  open: () => {
    set({ security: null, error: null });
    return get().fetch();
  },

  fetch: async () => {
    try {
      set({ security: await securityService.get(), error: null });
    } catch (e) {
      set({ error: errorMessage(e) });
    }
  },

  changeSecret: async (current, next) => {
    await securityService.changeSecret(current, next);
    await get().fetch();
  },

  disconnectPhone: async (id) => {
    await securityService.disconnectPhone(id);
    await get().fetch();
  },

  disconnectOtherPhones: async () => {
    await securityService.disconnectOtherPhones();
    await get().fetch();
  },
}));
