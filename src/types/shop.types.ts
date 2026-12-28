export interface Shop {
  id: string;
  name: string;
  address: string;
  phone: string;
  is_active: boolean;
  created_at: string;
  /** Rendus au superadmin seulement. */
  activated_at?: string | null;
  activation_deadline?: string | null;
}

export interface Owner {
  id: string;
  shop_id: string;
  name: string;
  role: 'owner';
}

export interface AuthSession {
  shop: Shop;
  owner: Owner;
  /** Boutique activée : la connexion demande le code secret. */
  activated?: boolean;
}
