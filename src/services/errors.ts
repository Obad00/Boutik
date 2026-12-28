/** Refus renvoyé par la couche data (mock ou API), avec le détail utile à l'écran. */
export class ServiceError extends Error {
  readonly status: number;
  readonly data: Record<string, unknown>;

  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ServiceError';
    this.status = status;
    this.data = data;
  }
}

/** Message affichable : celui du serveur s'il a répondu, sinon un problème de connexion. */
export function errorMessage(error: unknown): string {
  return error instanceof ServiceError ? error.message : 'Connexion impossible. Vérifie ton réseau et réessaie.';
}
