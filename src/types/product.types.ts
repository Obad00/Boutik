export type ProductUnit = 'piece' | 'sachet' | 'carton' | 'kg' | 'litre' | 'boite';

export const UNIT_LABELS: Record<ProductUnit, string> = {
  piece: 'pièce',
  sachet: 'sachet',
  carton: 'carton',
  kg: 'kg',
  litre: 'litre',
  boite: 'boîte',
};

export interface Product {
  id: string;
  shop_id: string;
  name: string;
  price_sell: number;
  price_buy?: number;
  category_id: string;
  unit: ProductUnit;
  stock_quantity: number;
  stock_alert_threshold: number;
  created_at: string;
  archived_at?: string | null;
}

export interface ProductInput {
  name: string;
  price_sell: number;
  price_buy?: number;
  category_id: string;
  unit: ProductUnit;
  stock_quantity: number;
  stock_alert_threshold: number;
}

/** Le stock ne se change que par une correction, avec son motif. */
export type ProductUpdate = Omit<Partial<ProductInput>, 'stock_quantity'>;

/** `expected_stock` : stock affiché pendant le comptage. S'il a changé, rien n'est enregistré. */
export interface StockCorrectionInput {
  new_stock: number;
  expected_stock: number;
  reason: string;
}
