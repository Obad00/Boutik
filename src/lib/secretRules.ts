// Mêmes règles que le serveur (App\Support\SecretRules), qui décide. Ici : réponse immédiate.

const UP = '01234567890123456789';
const DOWN = '98765432109876543210';

function isEasy(value: string): boolean {
  return UP.includes(value) || DOWN.includes(value) || /^(.{1,3})\1+$/.test(value);
}

export function checkSecret(secret: string): string | null {
  return isEasy(secret) ? 'Ce code secret est trop facile à deviner. Choisis-en un autre.' : null;
}

export function checkPin(pin: string, secret?: string): string | null {
  if (isEasy(pin)) return 'Ce code PIN est trop facile à deviner. Choisis-en un autre.';
  if (secret?.includes(pin)) return 'Le code PIN ne doit pas se trouver dans le code secret.';
  return null;
}
