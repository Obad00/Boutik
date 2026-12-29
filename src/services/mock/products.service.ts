import type { IProductsService } from '../interfaces';
import type { Product, ProductInput, ProductUpdate, StockCorrectionInput, StockMovement } from '../../types';
import { ServiceError } from '../errors';
import { db, once, uid, nowISO } from './db';

const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));

class MockProductsService implements IProductsService {
  async list(shop_id: string): Promise<Product[]> {
    await delay();
    return db.products.filter((p) => p.shop_id === shop_id && !p.archived_at);
  }

  async get(shop_id: string, id: string): Promise<Product | undefined> {
    await delay();
    return db.products.find((p) => p.shop_id === shop_id && p.id === id);
  }

  async create(shop_id: string, input: ProductInput): Promise<Product> {
    await delay();
    const product: Product = { id: uid('prod'), shop_id, created_at: nowISO(), ...input };
    db.products.push(product);
    return product;
  }

  async update(shop_id: string, id: string, input: ProductUpdate): Promise<Product> {
    await delay();
    const p = db.products.find((x) => x.shop_id === shop_id && x.id === id);
    if (!p) throw new Error('Produit introuvable pour cette boutique');
    Object.assign(p, input);
    return p;
  }

  async archive(shop_id: string, id: string): Promise<void> {
    await this.setArchived(shop_id, id, nowISO());
  }

  async restore(shop_id: string, id: string): Promise<void> {
    await this.setArchived(shop_id, id, null);
  }

  async listArchived(shop_id: string): Promise<Product[]> {
    await delay();
    return db.products.filter((p) => p.shop_id === shop_id && p.archived_at);
  }

  private async setArchived(shop_id: string, id: string, archived_at: string | null): Promise<void> {
    await delay();
    const p = db.products.find((x) => x.shop_id === shop_id && x.id === id);
    if (p) p.archived_at = archived_at;
  }

  async correctStock(shop_id: string, id: string, input: StockCorrectionInput, request_id: string): Promise<StockMovement> {
    return once(request_id, async () => {
      await delay();
      const p = db.products.find((x) => x.shop_id === shop_id && x.id === id);
      if (!p) throw new ServiceError('Produit introuvable', 404);
      if (input.expected_stock !== p.stock_quantity) {
        throw new ServiceError("Le stock a changé entre-temps. Rien n'a été enregistré.", 409, {
          code: 'stock_changed',
          stock_quantity: p.stock_quantity,
        });
      }
      const movement: StockMovement = {
        id: uid('stkmv'),
        shop_id,
        product_id: id,
        product_name: p.name,
        type: input.new_stock > p.stock_quantity ? 'in' : 'out',
        quantity: Math.abs(input.new_stock - p.stock_quantity),
        reason: `Correction : ${input.reason}`,
        created_at: nowISO(),
        old_stock: p.stock_quantity,
        new_stock: input.new_stock,
      };
      p.stock_quantity = input.new_stock;
      db.stockMovements.push(movement);
      return movement;
    });
  }

  async adjustStock(shop_id: string, id: string, delta: number): Promise<Product> {
    await delay(60);
    const p = db.products.find((x) => x.shop_id === shop_id && x.id === id);
    if (!p) throw new Error('Produit introuvable pour cette boutique');
    p.stock_quantity += delta;
    return p;
  }
}

export const productsService = new MockProductsService();
