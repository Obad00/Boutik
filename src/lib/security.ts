import type { SecurityEvent } from '../types';

const ACTIONS: Record<string, string> = {
  activated: 'Boutique activée',
  secret_changed: 'Code secret changé',
  pin_changed: 'Code PIN changé',
  phone_disconnected: 'Un téléphone déconnecté',
  phones_disconnected: 'Téléphones déconnectés',
  activation_code_created: "Code d'activation créé",
  attempts_reset: 'Essais débloqués',
};

export const eventLabel = (event: SecurityEvent) => ACTIONS[event.action] ?? 'Autre action';

/** « Aujourd'hui à 14:05 », « Hier à 09:30 », « 12 janv. à 18:20 ». */
export function whenLabel(value: string, now = new Date()): string {
  const date = new Date(value);
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / 86_400_000);
  const day =
    days === 0 ? "Aujourd'hui" : days === 1 ? 'Hier' : days === -1 ? 'Demain' : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return `${day} à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
}

export const dayLabel = (value: string) => new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

/** Sur iPhone, Safari peut effacer la session après 7 jours : l'app doit être sur l'écran d'accueil. */
export function needsIosInstall(): boolean {
  return /iPhone|iPad/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches;
}
