import type { ISettingsService } from '../interfaces';
import type { ShopSettings } from '../../types';
import { ServiceError } from '../errors';
import { db } from './db';

const delay = (ms = 80) => new Promise((r) => setTimeout(r, ms));

class MockSettingsService implements ISettingsService {
  async get(shop_id: string): Promise<ShopSettings> {
    await delay();
    const s = db.settings.find((x) => x.shop_id === shop_id);
    if (!s) throw new Error('Paramètres introuvables pour cette boutique');
    return s;
  }

  async update(shop_id: string, input: Partial<ShopSettings>): Promise<ShopSettings> {
    await delay();
    const s = db.settings.find((x) => x.shop_id === shop_id);
    if (!s) throw new Error('Paramètres introuvables pour cette boutique');
    const { admin_pin, current_admin_pin, ...fields } = input;
    if (admin_pin) {
      if (!current_admin_pin) throw new ServiceError('Entre ton ancien code PIN.', 422, { code: 'current_pin_required' });
      if (current_admin_pin !== s.admin_pin) {
        throw new ServiceError("L'ancien code PIN est incorrect.", 422, { code: 'current_pin_incorrect' });
      }
      s.admin_pin = admin_pin;
    }
    Object.assign(s, fields);
    return s;
  }
}

export const settingsService = new MockSettingsService();
