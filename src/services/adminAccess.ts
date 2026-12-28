// Lien entre la couche réseau et l'écran : quand le serveur demande le code PIN, l'écran
// l'affiche puis répond. Module à part pour éviter un cycle d'imports (http -> store -> client -> http).

let askForPin: () => Promise<boolean> = async () => false;

export function onAdminAccessRequired(handler: () => Promise<boolean>): void {
  askForPin = handler;
}

/** Vrai si le boutiquier a donné le bon PIN, faux s'il a quitté l'espace admin. */
export function requestAdminAccess(): Promise<boolean> {
  return askForPin();
}
