export interface ShopSettings {
  id: string;
  shop_id: string;
  shop_name: string;
  address: string;
  phone: string;
  receipt_footer?: string;
  /** Envoyés seulement pour changer le PIN, jamais renvoyés par le serveur. */
  admin_pin?: string;
  current_admin_pin?: string;
}
