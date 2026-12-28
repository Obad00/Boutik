import type { ISecurityService } from '../interfaces';
import type { ShopSecurity } from '../../types';
import { saveDeviceToken } from '../deviceToken';
import { apiFetch } from './http';

class ApiSecurityService implements ISecurityService {
  get(): Promise<ShopSecurity> {
    return apiFetch<ShopSecurity>('/auth/security');
  }

  async changeSecret(current: string, next: string): Promise<void> {
    const res = await apiFetch<{ device_tokens?: { secret?: string } }>('/auth/secret', {
      method: 'PUT',
      body: { current_secret: current, secret: next },
      device: ['secret'],
    });
    saveDeviceToken('secret', res.device_tokens?.secret);
  }

  async disconnectPhone(id: number): Promise<void> {
    await apiFetch(`/auth/phones/${id}`, { method: 'DELETE' });
  }

  async disconnectOtherPhones(): Promise<void> {
    await apiFetch('/auth/phones', { method: 'DELETE' });
  }
}

export const securityService = new ApiSecurityService();
