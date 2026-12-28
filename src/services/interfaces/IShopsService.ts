import type { SecurityEvent, Shop } from '../../types';

export interface CreateShopInput {
  name: string;
  address: string;
  phone: string;
}

/** Rendu une seule fois, à la création. */
export interface ActivationCode {
  activation_code: string;
  activation_expires_at: string;
}

export interface ShopSupport {
  activated_at: string | null;
  activation_expires_at: string | null;
  activation_deadline: string | null;
  phones_count: number;
  events: SecurityEvent[];
}

export interface CreatedShop extends ActivationCode {
  shop: Shop;
  code: string;
}

export interface IShopsService {
  list(): Promise<Shop[]>;
  create(input: CreateShopInput): Promise<CreatedShop>;
  update(shop_id: string, input: Partial<CreateShopInput>): Promise<Shop>;
  getCode(shop_id: string): Promise<string | undefined>;
  /** Désactivation logique (le code d'accès cesse de fonctionner, les données sont conservées) — pas une suppression. */
  deactivate(shop_id: string): Promise<void>;
  reactivate(shop_id: string): Promise<Shop>;
  getSupport(shop_id: string): Promise<ShopSupport>;
  /** Annule le code précédent. Ne déconnecte personne. */
  createActivationCode(shop_id: string): Promise<ActivationCode>;
  disconnectPhones(shop_id: string): Promise<void>;
  resetAttempts(shop_id: string): Promise<void>;
}
