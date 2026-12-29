// Données de travail gardées sur le téléphone, par boutique : panier et opérations à confirmer.
// Un stockage plein ou bloqué ne doit jamais empêcher de vendre : on continue en mémoire.

export function readData<T>(kind: 'cart' | 'pending', shopId: string, fallback: T): T {
  try {
    const text = localStorage.getItem(`etal_${kind}_${shopId}`);
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeData(kind: 'cart' | 'pending', shopId: string, value: object): void {
  try {
    const key = `etal_${kind}_${shopId}`;
    if (Object.keys(value).length) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // Voir plus haut.
  }
}
