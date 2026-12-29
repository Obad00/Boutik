import { create } from 'zustand';
import { requestsService } from '../services/client';
import { UnconfirmedError, isRefusal } from '../services/errors';
import { readData, writeData } from '../services/phoneData';

/** Opération envoyée, dont on ne sait pas encore si le serveur l'a enregistrée. */
export interface Pending<P = unknown> {
  request_id: string;
  payload: P;
}

interface PendingState {
  shopId: string | null;
  items: Record<string, Pending>;
  sending: Record<string, boolean>;
  open: (shopId: string) => void;
  /**
   * Envoie l'opération avec un numéro unique. Si une même opération attend déjà sa confirmation, c'est elle
   * qui repart, avec son numéro et son contenu d'origine : le serveur ne la compte jamais deux fois.
   */
  sendOnce: <P, R>(key: string, payload: P, send: (payload: P, request_id: string) => Promise<R>) => Promise<R>;
  /** Voir IRequestsService.release. */
  release: (key: string) => Promise<boolean>;
}

function newRequestId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const inFlight = new Map<string, Promise<unknown>>();

export const usePendingStore = create<PendingState>((set, get) => {
  function save(items: Record<string, Pending>) {
    set({ items });
    const { shopId } = get();
    if (shopId) writeData('pending', shopId, items);
  }

  function remove(key: string) {
    const { [key]: _done, ...rest } = get().items;
    save(rest);
  }

  async function attempt<P, R>(key: string, payload: P, send: (payload: P, request_id: string) => Promise<R>): Promise<R> {
    const pending = (get().items[key] as Pending<P> | undefined) ?? { request_id: newRequestId(), payload };
    // Gardée avant l'envoi : si l'app se ferme maintenant, on saura qu'elle est à confirmer.
    save({ ...get().items, [key]: pending });
    try {
      const result = await send(pending.payload, pending.request_id);
      remove(key);
      return result;
    } catch (error) {
      if (!isRefusal(error)) throw new UnconfirmedError();
      remove(key);
      throw error;
    }
  }

  return {
    shopId: null,
    items: {},
    sending: {},

    open: (shopId) => {
      if (get().shopId !== shopId) set({ shopId, items: readData('pending', shopId, {}) });
    },

    sendOnce: <P, R>(key: string, payload: P, send: (payload: P, request_id: string) => Promise<R>) => {
      const current = inFlight.get(key);
      if (current) return current as Promise<R>;

      set({ sending: { ...get().sending, [key]: true } });
      const promise = attempt(key, payload, send).finally(() => {
        inFlight.delete(key);
        set({ sending: { ...get().sending, [key]: false } });
      });
      inFlight.set(key, promise);
      return promise;
    },

    release: async (key) => {
      const pending = get().items[key];
      if (!pending) return true;
      const released = await requestsService.release(pending.request_id);
      if (released) remove(key);
      return released;
    },
  };
});
