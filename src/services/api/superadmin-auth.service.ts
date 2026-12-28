import type { ISuperadminAuthService, SuperadminSession } from '../interfaces';
import { ServiceError } from '../errors';
import { saveDeviceToken } from '../deviceToken';
import { apiFetch, clearToken, getToken, setToken } from './http';

interface SuperadminLoginResponse {
  token: string;
  device_token?: string;
  superadmin: SuperadminSession;
}

class ApiSuperadminAuthService implements ISuperadminAuthService {
  async login(email: string, password: string): Promise<SuperadminSession | null> {
    try {
      const res = await apiFetch<SuperadminLoginResponse>('/superadmin/login', {
        method: 'POST',
        body: { email, password },
        scope: 'none',
        device: ['superadmin'],
      });
      saveDeviceToken('superadmin', res.device_token);
      setToken('superadmin', res.token);
      return res.superadmin;
    } catch (error) {
      if (error instanceof ServiceError && error.status === 401) return null;
      throw error;
    }
  }

  getToken(): string | null {
    return getToken('superadmin');
  }

  logout(): void {
    clearToken('superadmin');
  }
}

export const superadminAuthService = new ApiSuperadminAuthService();
