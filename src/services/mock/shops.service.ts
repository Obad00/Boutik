import type { IShopsService, ActivationCode, CreateShopInput, CreatedShop, ShopSupport } from '../interfaces';
import type { SecurityEvent, Shop } from '../../types';
import { db, uid, nowISO, generateUniqueShopCode } from './db';

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

class MockShopsService implements IShopsService {
  async list(): Promise<Shop[]> {
    await delay(100);
    return [...db.shops].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async create(input: CreateShopInput): Promise<CreatedShop> {
    await delay();
    const shop_id = uid('shop');
    const code = generateUniqueShopCode(input.name);

    const shop: Shop = {
      id: shop_id,
      name: input.name,
      address: input.address,
      phone: input.phone,
      is_active: true,
      created_at: nowISO(),
    };
    db.shops.push(shop);
    db.shopCodes[code] = shop_id;
    db.access[shop_id] = { events: [] };

    // Paramètres par défaut + une catégorie de départ, pour que la boutique
    // soit immédiatement utilisable dès la première connexion du boutiquier.
    db.settings.push({
      id: uid('set'),
      shop_id,
      shop_name: input.name,
      address: input.address,
      phone: input.phone,
      receipt_footer: 'Merci de votre visite !',
      admin_pin: '1234',
    });
    db.categories.push({ id: uid('cat'), shop_id, name: 'Général' });

    return { shop, code, ...(await this.createActivationCode(shop_id)) };
  }

  async update(shop_id: string, input: Partial<CreateShopInput>): Promise<Shop> {
    await delay();
    const shop = db.shops.find((s) => s.id === shop_id);
    if (!shop) throw new Error('Boutique introuvable');
    Object.assign(shop, input);

    // Garde les paramètres de la boutique (utilisés sur le ticket) synchronisés
    const settings = db.settings.find((s) => s.shop_id === shop_id);
    if (settings) {
      if (input.name) settings.shop_name = input.name;
      if (input.address) settings.address = input.address;
      if (input.phone) settings.phone = input.phone;
    }

    return shop;
  }

  async getCode(shop_id: string): Promise<string | undefined> {
    await delay(50);
    return Object.entries(db.shopCodes).find(([, id]) => id === shop_id)?.[0];
  }

  async deactivate(shop_id: string): Promise<void> {
    await delay();
    const shop = db.shops.find((s) => s.id === shop_id);
    if (shop) shop.is_active = false;
  }

  async reactivate(shop_id: string): Promise<Shop> {
    await delay();
    const shop = db.shops.find((s) => s.id === shop_id);
    if (!shop) throw new Error('Boutique introuvable');
    shop.is_active = true;
    return shop;
  }

  async getSupport(shop_id: string): Promise<ShopSupport> {
    const { activated_at, activation_expires_at, events } = db.access[shop_id];
    return {
      activated_at: activated_at ?? null,
      activation_expires_at: activation_expires_at ?? null,
      activation_deadline: null,
      phones_count: 0,
      events: [...events],
    };
  }

  async createActivationCode(shop_id: string): Promise<ActivationCode> {
    const letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    const code = Array.from({ length: 8 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    const activation_expires_at = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    Object.assign(db.access[shop_id], { activation_code: code, activation_expires_at });
    this.trace(shop_id, 'activation_code_created');
    return { activation_code: `${code.slice(0, 4)}-${code.slice(4)}`, activation_expires_at };
  }

  async disconnectPhones(shop_id: string): Promise<void> {
    this.trace(shop_id, 'phones_disconnected');
  }

  async resetAttempts(shop_id: string): Promise<void> {
    this.trace(shop_id, 'attempts_reset');
  }

  private trace(shop_id: string, action: SecurityEvent['action']) {
    db.access[shop_id].events.unshift({ actor: 'superadmin', action, created_at: nowISO() });
  }
}

export const shopsService = new MockShopsService();
