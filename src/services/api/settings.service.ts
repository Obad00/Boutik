import type { ISettingsService } from '../interfaces';
import type { ShopSettings } from '../../types';
import { saveDeviceToken } from '../deviceToken';
import { apiFetch } from './http';

class ApiSettingsService implements ISettingsService {
  async get(_shop_id: string): Promise<ShopSettings> {
    return apiFetch<ShopSettings>('/settings');
  }

  async update(_shop_id: string, input: Partial<ShopSettings>): Promise<ShopSettings> {
    const { device_token, ...settings } = await apiFetch<ShopSettings & { device_token?: string }>('/settings', {
      method: 'PUT',
      body: input,
      device: ['pin'],
    });
    saveDeviceToken('pin', device_token);
    return settings;
  }
}

export const settingsService = new ApiSettingsService();
