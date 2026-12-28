import type { ShopSecurity } from '../../types';

/** Espace admin du patron : code secret et téléphones connectés. */
export interface ISecurityService {
  get(): Promise<ShopSecurity>;
  /** Déconnecte tous les autres téléphones. */
  changeSecret(current: string, next: string): Promise<void>;
  disconnectPhone(id: number): Promise<void>;
  /** Tous, sauf ce téléphone. */
  disconnectOtherPhones(): Promise<void>;
}
