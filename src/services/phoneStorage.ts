// Session de la boutique, gardée quand l'app est fermée : le téléphone du jour reste connecté.
// Les versions d'avant la gardaient dans sessionStorage : on la reprend une fois, sans déconnecter.

function storage(kind: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    return globalThis[kind] ?? null;
  } catch {
    return null; // Stockage bloqué par le navigateur.
  }
}

export const phoneStorage = {
  get(key: string): string | null {
    const kept = storage('localStorage')?.getItem(key);
    if (kept) return kept;
    const previous = storage('sessionStorage')?.getItem(key) ?? null;
    if (previous) phoneStorage.set(key, previous);
    return previous;
  },

  set(key: string, value: string): void {
    try {
      const local = storage('localStorage');
      if (!local) throw new Error('localStorage indisponible');
      local.setItem(key, value);
      storage('sessionStorage')?.removeItem(key);
    } catch {
      storage('sessionStorage')?.setItem(key, value);
    }
  },

  remove(key: string): void {
    storage('localStorage')?.removeItem(key);
    storage('sessionStorage')?.removeItem(key);
  },
};
