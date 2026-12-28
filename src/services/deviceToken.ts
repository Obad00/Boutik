// Marque ce téléphone comme connu du serveur : il garde son propre quota d'essais, qu'un
// inconnu ne peut pas épuiser. N'ouvre aucun accès, donc conservé après la déconnexion.

export type DeviceKind = 'code' | 'secret' | 'pin' | 'superadmin';

const key = (kind: DeviceKind) => `etal_device_${kind}`;

export function getDeviceToken(kind: DeviceKind): string | null {
  try {
    return localStorage.getItem(key(kind));
  } catch {
    return null;
  }
}

export function saveDeviceToken(kind: DeviceKind, token: string | undefined): void {
  if (!token) return;
  try {
    localStorage.setItem(key(kind), token);
  } catch {
    // Stockage bloqué : le téléphone reste simplement « inconnu ».
  }
}
