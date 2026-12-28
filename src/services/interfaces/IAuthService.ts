import type { AuthSession } from '../../types';

export interface IAuthService {
  /** null si le code est faux ; échoue avec un message pour tout autre refus. */
  loginWithShopCode(shop_code: string): Promise<AuthSession | null>;
  getSession(): AuthSession | null;
  logout(): void;
  /** Ouvre l'accès admin. Échoue avec un message si le PIN est refusé. */
  verifyAdminPin(pin: string): Promise<void>;
  closeAdminAccess(): void;
}
