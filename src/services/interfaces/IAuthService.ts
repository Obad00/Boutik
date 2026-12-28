import type { AuthSession } from '../../types';

export interface ActivationInput {
  shop_code: string;
  activation_code: string;
  secret: string;
  pin: string;
}

export interface IAuthService {
  /**
   * null si le code boutique est faux ; échoue avec un message pour tout autre refus.
   * `data.code` dit quoi faire : secret_required, secret_incorrect, activation_required.
   */
  loginWithShopCode(shop_code: string, secret?: string): Promise<AuthSession | null>;
  /** Vérifie les deux codes sans les utiliser. Rend le nom de la boutique. */
  checkActivation(shop_code: string, activation_code: string): Promise<string>;
  /** Choisit le secret et le PIN, connecte ce téléphone et déconnecte tous les autres. */
  activate(input: ActivationInput): Promise<AuthSession>;
  getSession(): AuthSession | null;
  logout(): void;
  /** Ouvre l'accès admin. Échoue avec un message si le PIN est refusé. */
  verifyAdminPin(pin: string): Promise<void>;
  closeAdminAccess(): void;
}
