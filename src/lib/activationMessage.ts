import { APP_NAME } from './constants';

/** Message prêt à coller dans WhatsApp. Ne contient ni code secret ni PIN : le patron les choisit lui-même. */
export function activationMessage(input: { origin: string; shopName: string; shopCode: string; activationCode: string; expiresAt: string }): string {
  const expires = new Date(input.expiresAt).toLocaleString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
  return [
    `Bonjour, voici de quoi activer « ${input.shopName} » dans ${APP_NAME}.`,
    '',
    `1. Ouvre ce lien : ${input.origin}/activer`,
    `2. Code boutique : ${input.shopCode}`,
    `3. Code d'activation : ${input.activationCode}`,
    '',
    `Ce code marche une seule fois, jusqu'au ${expires}.`,
    'Tu choisiras ton code secret et ton code PIN. Ne les donne à personne, même pas à nous.',
  ].join('\n');
}
