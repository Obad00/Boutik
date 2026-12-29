import { create } from 'zustand';
import type { AuthSession } from '../types';
import type { ActivationInput } from '../services/interfaces';
import { authService } from '../services/client';
import { ServiceError, errorMessage } from '../services/errors';
import { useCartStore } from './cartStore';
import { usePendingStore } from './pendingStore';

/** Ce que l'écran de connexion doit montrer ensuite. */
export type LoginResult = 'ok' | 'secret' | 'activation' | 'failed';

interface AuthState {
  session: AuthSession | null;
  isInitializing: boolean;
  isLoading: boolean;
  error: string | null;
  /** Explique au boutiquier pourquoi il est revenu à la connexion. */
  notice: string | null;
  init: () => void;
  login: (shopCode: string, secret?: string) => Promise<LoginResult>;
  /** Échoue avec le message à afficher si l'activation est refusée. */
  activate: (input: ActivationInput) => Promise<void>;
  clearError: () => void;
  logout: () => void;
  /** Session refusée par le serveur : téléphone déconnecté à distance ou non utilisé depuis 60 jours. */
  disconnected: () => void;
}

/** Chaque boutique retrouve son panier et ses opérations à confirmer, jamais ceux d'une autre. */
function enter(session: AuthSession) {
  useCartStore.getState().open(session.shop.id);
  usePendingStore.getState().open(session.shop.id);
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  // Vrai jusqu'à ce que init() ait relu la session — RequireAuth doit
  // attendre ça avant de décider de rediriger vers /login, sinon le premier
  // rendu (session encore null) redirige avant que init() n'ait tourné
  // (useEffect s'exécute après le commit, et l'effet interne de <Navigate>
  // se déclenche avant celui d'App car il est plus profond dans l'arbre).
  isInitializing: true,
  isLoading: false,
  error: null,
  notice: null,

  init: () => {
    const session = authService.getSession();
    if (session) enter(session);
    set({ session, isInitializing: false });
  },

  login: async (shopCode, secret) => {
    set({ isLoading: true, error: null });
    try {
      const session = await authService.loginWithShopCode(shopCode, secret);
      if (!session) {
        set({ isLoading: false, error: 'Code boutique invalide. Vérifiez et réessayez.' });
        return 'failed';
      }
      enter(session);
      set({ session, isLoading: false, notice: null });
      return 'ok';
    } catch (e) {
      const code = e instanceof ServiceError ? e.data.code : null;
      const askSecret = code === 'secret_required';
      set({ isLoading: false, error: askSecret ? null : errorMessage(e) });
      if (askSecret) return 'secret';
      return code === 'activation_required' ? 'activation' : 'failed';
    }
  },

  activate: async (input) => {
    const session = await authService.activate(input);
    enter(session);
    set({ session, error: null, notice: null });
  },

  clearError: () => set({ error: null }),

  logout: () => {
    authService.logout();
    set({ session: null, notice: null });
  },

  disconnected: () => {
    if (!get().session) return;
    authService.logout();
    set({ session: null, notice: 'Ce téléphone a été déconnecté. Reconnecte-toi.' });
  },
}));
