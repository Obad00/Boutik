import type { Product, ProductInput, ProductUpdate, StockCorrectionInput, StockMovement } from '../../types';

export interface IProductsService {
  list(shop_id: string): Promise<Product[]>;
  get(shop_id: string, id: string): Promise<Product | undefined>;
  create(shop_id: string, input: ProductInput): Promise<Product>;
  update(shop_id: string, id: string, input: ProductUpdate): Promise<Product>;
  /** Quitte les listes, sans rien effacer. */
  archive(shop_id: string, id: string): Promise<void>;
  listArchived(shop_id: string): Promise<Product[]>;
  restore(shop_id: string, id: string): Promise<void>;
  correctStock(shop_id: string, id: string, input: StockCorrectionInput, request_id: string): Promise<StockMovement>;
}
