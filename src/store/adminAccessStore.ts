import { create } from 'zustand';
import { authService } from '../services/client';
import { onAdminAccessRequired } from '../services/adminAccess';

interface AdminAccessState {
  /** « expired » : le PIN est redemandé par-dessus l'écran, la saisie en cours est gardée. */
  status: 'closed' | 'open' | 'expired';
  /** Échoue avec le message à afficher si le PIN est refusé. */
  open: (pin: string) => Promise<void>;
  expire: () => void;
  leave: () => void;
}

/** Enregistrements en attente du PIN. */
let waiting: Array<(granted: boolean) => void> = [];

function answer(granted: boolean) {
  const resolvers = waiting;
  waiting = [];
  resolvers.forEach((resolve) => resolve(granted));
}

// Gardé en mémoire seulement : recharger la page redemande le PIN.
export const useAdminAccessStore = create<AdminAccessState>((set, get) => ({
  status: 'closed',

  open: async (pin) => {
    await authService.verifyAdminPin(pin);
    set({ status: 'open' });
    answer(true);
  },

  expire: () => {
    if (get().status === 'open') set({ status: 'expired' });
  },

  leave: () => {
    if (get().status === 'closed') return;
    authService.closeAdminAccess();
    set({ status: 'closed' });
    answer(false);
  },
}));

onAdminAccessRequired(() => {
  if (useAdminAccessStore.getState().status === 'closed') return Promise.resolve(false);
  useAdminAccessStore.setState({ status: 'expired' });
  return new Promise((resolve) => waiting.push(resolve));
});
