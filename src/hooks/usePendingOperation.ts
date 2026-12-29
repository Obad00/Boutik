import { useState } from 'react';
import { usePendingStore, type Pending } from '../store/pendingStore';
import { UnconfirmedError, errorMessage } from '../services/errors';

/**
 * Un formulaire qui enregistre une opération une seule fois.
 * `pending` : contenu parti sans réponse sûre ; le formulaire reste figé dessus jusqu'à « Réessayer » ou « Modifier ».
 */
export function usePendingOperation<P>(key: string) {
  const item = usePendingStore((s) => s.items[key]) as Pending<P> | undefined;
  const isSending = usePendingStore((s) => !!s.sending[key]);
  const release = usePendingStore((s) => s.release);
  const [error, setError] = useState<unknown>(null);
  const [isReleasing, setIsReleasing] = useState(false);

  /** true : l'opération est enregistrée. */
  async function run(record: () => Promise<unknown>): Promise<boolean> {
    setError(null);
    try {
      await record();
      return true;
    } catch (e) {
      // Non confirmée : `pending` porte déjà l'information.
      if (!(e instanceof UnconfirmedError)) setError(e);
      return false;
    }
  }

  /** Déverrouille le formulaire. Si l'opération était en fait enregistrée, la renvoyer rend son résultat. */
  async function modify(record: () => Promise<unknown>): Promise<boolean> {
    setError(null);
    setIsReleasing(true);
    try {
      return (await release(key)) ? false : await run(record);
    } catch (e) {
      setError(e);
      return false;
    } finally {
      setIsReleasing(false);
    }
  }

  return {
    pending: item?.payload,
    isUnconfirmed: !!item && !isSending,
    isBusy: isSending || isReleasing,
    error,
    message: error ? errorMessage(error) : null,
    clearError: () => setError(null),
    run,
    modify,
  };
}
