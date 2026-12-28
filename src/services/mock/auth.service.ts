import type { ActivationInput, IAuthService } from '../interfaces';
import type { AuthSession } from '../../types';
import { ServiceError } from '../errors';
import { phoneStorage } from '../phoneStorage';
import { db, nowISO } from './db';

const SESSION_KEY = 'boutik_session';

class MockAuthService implements IAuthService {
  async loginWithShopCode(shop_code: string, secret?: string): Promise<AuthSession | null> {
    const code = shop_code.trim().toUpperCase();
    const shop_id = db.shopCodes[code];
    if (!shop_id) return null;
    const expected = db.access[shop_id]?.secret;
    if (expected && !secret) throw new ServiceError('Entre ton code secret.', 401, { code: 'secret_required' });
    if (expected && secret !== expected) throw new ServiceError('Code secret incorrect.', 401, { code: 'secret_incorrect' });
    return this.enter(shop_id);
  }

  async checkActivation(shop_code: string, activation_code: string): Promise<string> {
    const shop_id = this.findActivation(shop_code, activation_code);
    return db.shops.find((s) => s.id === shop_id)!.name;
  }

  async activate({ shop_code, activation_code, secret, pin }: ActivationInput): Promise<AuthSession> {
    const shop_id = this.findActivation(shop_code, activation_code);
    const access = db.access[shop_id];
    access.secret = secret;
    access.activated_at ??= nowISO();
    access.activation_code = undefined;
    access.events.unshift({ actor: 'shop', action: 'activated', created_at: nowISO() });
    const settings = db.settings.find((s) => s.shop_id === shop_id);
    if (settings) settings.admin_pin = pin;
    return this.enter(shop_id)!;
  }

  private findActivation(shop_code: string, activation_code: string): string {
    const shop_id = db.shopCodes[shop_code.trim().toUpperCase()];
    const expected = db.access[shop_id]?.activation_code;
    if (!expected || activation_code.toUpperCase().replace(/[^A-Z0-9]/g, '') !== expected) {
      throw new ServiceError("Code boutique ou code d'activation incorrect.", 422, { code: 'activation_incorrect' });
    }
    return shop_id;
  }

  private enter(shop_id: string): AuthSession | null {
    const shop = db.shops.find((s) => s.id === shop_id);
    if (!shop) return null;
    const session: AuthSession = {
      shop,
      owner: { id: `owner_${shop_id}`, shop_id, name: 'Propriétaire', role: 'owner' },
      activated: !!db.access[shop_id]?.secret,
    };
    phoneStorage.set(SESSION_KEY, JSON.stringify(session));
    return session;
  }

  getSession(): AuthSession | null {
    try {
      const raw = phoneStorage.get(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }

  logout(): void {
    phoneStorage.remove(SESSION_KEY);
  }

  async verifyAdminPin(pin: string): Promise<void> {
    const shop_id = this.getSession()?.shop.id;
    const settings = db.settings.find((s) => s.shop_id === shop_id);
    if (settings?.admin_pin !== pin) throw new ServiceError('Code PIN incorrect.', 403, { code: 'pin_incorrect' });
  }

  closeAdminAccess(): void {}
}

export const authService = new MockAuthService();
