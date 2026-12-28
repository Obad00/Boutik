import type { IAuthService } from '../interfaces';
import type { AuthSession } from '../../types';
import { ServiceError } from '../errors';
import { saveDeviceToken } from '../deviceToken';
import { apiFetch, clearToken, notifyServer, setToken } from './http';

const SESSION_KEY = 'boutik_session';

interface ShopLoginResponse {
  token: string;
  device_token?: string;
  shop: AuthSession['shop'];
  owner: AuthSession['owner'];
}

class ApiAuthService implements IAuthService {
  /** Fermeture en cours : à attendre avant de rouvrir, sinon elle fermerait le nouvel accès. */
  private closing: Promise<void> = Promise.resolve();

  async loginWithShopCode(shop_code: string): Promise<AuthSession | null> {
    try {
      const res = await apiFetch<ShopLoginResponse>('/auth/shop-login', {
        method: 'POST',
        body: { code: shop_code },
        scope: 'none',
        device: 'code',
      });
      saveDeviceToken('code', res.device_token);
      setToken('shop', res.token);
      const session: AuthSession = { shop: res.shop, owner: res.owner };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return session;
    } catch (error) {
      if (error instanceof ServiceError && error.status === 401) return null;
      throw error;
    }
  }

  getSession(): AuthSession | null {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }

  logout(): void {
    void notifyServer('POST', '/auth/logout'); // Avant d'effacer le jeton, dont il a besoin.
    sessionStorage.removeItem(SESSION_KEY);
    clearToken('shop');
  }

  async verifyAdminPin(pin: string): Promise<void> {
    await Promise.race([this.closing, new Promise((resolve) => setTimeout(resolve, 3000))]);
    const res = await apiFetch<{ ok: true; device_token?: string }>('/auth/verify-admin-pin', {
      method: 'POST',
      body: { pin },
      device: 'pin',
    });
    saveDeviceToken('pin', res.device_token);
  }

  closeAdminAccess(): void {
    this.closing = notifyServer('DELETE', '/auth/admin-access');
  }
}

export const authService = new ApiAuthService();
