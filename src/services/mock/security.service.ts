import type { ISecurityService } from '../interfaces';
import type { ShopSecurity } from '../../types';
import { ServiceError } from '../errors';
import { authService } from './auth.service';
import { db, nowISO } from './db';

class MockSecurityService implements ISecurityService {
  private access() {
    return db.access[authService.getSession()?.shop.id ?? ''] ?? { events: [] };
  }

  async get(): Promise<ShopSecurity> {
    const { secret, events } = this.access();
    return {
      activated: !!secret,
      activation_deadline: null,
      phones: [{ id: 1, type: 'Téléphone', last_used_at: nowISO(), current: true }],
      events: [...events],
    };
  }

  async changeSecret(current: string, next: string): Promise<void> {
    const access = this.access();
    if (access.secret !== current) {
      throw new ServiceError("L'ancien code secret est incorrect.", 422, { code: 'current_secret_incorrect' });
    }
    access.secret = next;
    access.events.unshift({ actor: 'shop', action: 'secret_changed', created_at: nowISO() });
  }

  // La démo ne connaît que ce téléphone.
  async disconnectPhone(): Promise<void> {}
  async disconnectOtherPhones(): Promise<void> {}
}

export const securityService = new MockSecurityService();
