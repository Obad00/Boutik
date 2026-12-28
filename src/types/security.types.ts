export interface ShopPhone {
  id: number;
  type: string;
  last_used_at: string;
  current: boolean;
}

export interface SecurityEvent {
  actor: 'shop' | 'superadmin';
  action: string;
  created_at: string;
}

export interface ShopSecurity {
  activated: boolean;
  /** Boutique pas encore activée : après cette date, une nouvelle connexion demande l'activation. */
  activation_deadline: string | null;
  phones: ShopPhone[];
  events: SecurityEvent[];
}
