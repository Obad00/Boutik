import type { ActivationInput, IAuthService } from '../interfaces';
import type { AuthSession } from '../../types';
import { ServiceError } from '../errors';
import { saveDeviceToken } from '../deviceToken';
import { phoneStorage } from '../phoneStorage';
import { apiFetch, clearToken, notifyServer, setToken } from './http';

const SESSION_KEY = 'boutik_session';

interface ShopLoginResponse {
  token: string;
  activated?: boolean;
  device_tokens?: { code?: string; secret?: string };
  shop: AuthSession['shop'];
  owner: AuthSession['owner'];
}

class ApiAuthService implements IAuthService {
  /** Fermeture en cours : à attendre avant de rouvrir, sinon elle fermerait le nouvel accès. */
  private closing: Promise<void> = Promise.resolve();

  async loginWithShopCode(shop_code: string, secret?: string): Promise<AuthSession | null> {
    try {
      const res = await apiFetch<ShopLoginResponse>('/auth/shop-login', {
        method: 'POST',
        body: { code: shop_code, secret },
        scope: 'none',
        device: ['code', 'secret'],
      });
      return this.keep(res);
    } catch (error) {
      if (error instanceof ServiceError && error.status === 401 && !error.data.code) return null;
      throw error;
    }
  }

  async checkActivation(shop_code: string, activation_code: string): Promise<string> {
    const res = await apiFetch<{ shop_name: string }>('/auth/activation-check', {
      method: 'POST',
      body: { code: shop_code, activation_code },
      scope: 'none',
    });
    return res.shop_name;
  }

  async activate({ shop_code, activation_code, secret, pin }: ActivationInput): Promise<AuthSession> {
    const res = await apiFetch<ShopLoginResponse>('/auth/activate', {
      method: 'POST',
      body: { code: shop_code, activation_code, secret, pin },
      scope: 'none',
    });
    return this.keep(res);
  }

  private keep(res: ShopLoginResponse): AuthSession {
    saveDeviceToken('code', res.device_tokens?.code);
    saveDeviceToken('secret', res.device_tokens?.secret);
    setToken('shop', res.token);
    const session: AuthSession = { shop: res.shop, owner: res.owner, activated: res.activated ?? false };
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
    void notifyServer('POST', '/auth/logout'); // Avant d'effacer le jeton, dont il a besoin.
    phoneStorage.remove(SESSION_KEY);
    clearToken('shop');
  }

  async verifyAdminPin(pin: string): Promise<void> {
    await Promise.race([this.closing, new Promise((resolve) => setTimeout(resolve, 3000))]);
    const res = await apiFetch<{ ok: true; device_token?: string }>('/auth/verify-admin-pin', {
      method: 'POST',
      body: { pin },
      device: ['pin'],
    });
    saveDeviceToken('pin', res.device_token);
  }

  closeAdminAccess(): void {
    this.closing = notifyServer('DELETE', '/auth/admin-access');
  }
}

export const authService = new ApiAuthService();
