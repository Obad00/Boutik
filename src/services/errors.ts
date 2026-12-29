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

/** Aucune réponse sûre du serveur : l'opération est peut-être déjà enregistrée. */
export class UnconfirmedError extends Error {
  constructor() {
    super('Opération non confirmée');
    this.name = 'UnconfirmedError';
  }
}

/**
 * Le serveur a lu l'opération et l'a refusée : rien n'est enregistré.
 * Les autres statuts (session expirée, panne…) arrivent avant cette lecture et ne disent rien d'un envoi précédent.
 */
export function isRefusal(error: unknown): error is ServiceError {
  return error instanceof ServiceError && [400, 404, 409, 422].includes(error.status);
}
