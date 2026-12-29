import type { IOrdersService, CreateOrderInput } from '../interfaces';
import type { Order, OrderItem } from '../../types';
import { formatFCFA } from '../../lib/currency';
import { cartTotal } from '../../lib/money';
import { ServiceError } from '../errors';
import { db, once, uid, nowISO } from './db';
import { productsService } from './products.service';
import { stockMovementsService } from './stock-movements.service';
import { cashMovementsService } from './cash-movements.service';
import { customersService } from './customers.service';

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms));

class MockOrdersService implements IOrdersService {
  async list(shop_id: string): Promise<Order[]> {
    await delay(100);
    return db.orders.filter((o) => o.shop_id === shop_id).sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async create(shop_id: string, input: CreateOrderInput, request_id: string): Promise<Order> {
    return once(request_id, () => this.record(shop_id, input));
  }

  async cancel(shop_id: string, order_id: string, reason: string, request_id: string): Promise<Order> {
    return once(request_id, async () => {
      await delay();
      const order = db.orders.find((o) => o.shop_id === shop_id && o.id === order_id);
      if (!order) throw new ServiceError('Ressource introuvable', 404);
      if (order.canceled_at) throw new ServiceError('Cette vente est déjà annulée.', 409, { code: 'already_canceled' });

      const title = `Annulation vente #${order_id.slice(-6)}`;
      if (order.payment_mode === 'credit' && order.customer_id) {
        const debt = db.customers.find((c) => c.id === order.customer_id)?.current_debt ?? 0;
        if (debt < order.total) {
          throw new ServiceError(`Annulation impossible : ${order.customer_name} doit ${formatFCFA(debt)}, moins que cette vente.`, 409);
        }
        await customersService.adjustDebt(shop_id, order.customer_id, -order.total);
      } else {
        await cashMovementsService.record(shop_id, 'out', order.total, title, order_id);
      }
      for (const item of order.items) {
        // Un mouvement « in » remet aussi la quantité en stock.
        await stockMovementsService.record(shop_id, item.product_id, item.product_name, 'in', item.quantity, title);
      }
      order.canceled_at = nowISO();
      order.cancel_reason = reason;
      return order;
    });
  }

  private async record(shop_id: string, { ...input }: CreateOrderInput): Promise<Order> {
    await delay();
    input.total = cartTotal(input.items);
    if (input.new_customer) {
      const { name, phone } = input.new_customer;
      const customer = await customersService.create(shop_id, { name, phone });
      input.customer_id = customer.id;
      input.customer_name = customer.name;
    }

    if (input.payment_mode === 'credit' && !input.customer_id) {
      throw new Error('Un client est requis pour une vente à crédit');
    }

    const order_id = uid('ord');
    const items: OrderItem[] = input.items.map((line) => ({
      id: uid('oit'),
      order_id,
      product_id: line.product_id,
      product_name: line.product_name,
      quantity: line.quantity,
      unit_price: line.unit_price,
    }));

    const order: Order = {
      id: order_id,
      shop_id,
      created_at: nowISO(),
      items,
      total: input.total,
      payment_mode: input.payment_mode,
      customer_id: input.customer_id,
      customer_name: input.customer_name,
    };
    db.orders.push(order);

    // Décrémente le stock + trace le mouvement pour chaque article
    for (const line of input.items) {
      await productsService.adjustStock(shop_id, line.product_id, -line.quantity);
      await stockMovementsService.record(
        shop_id,
        line.product_id,
        line.product_name,
        'out',
        line.quantity,
        `Vente #${order_id.slice(-6)}`
      );
    }

    if (input.payment_mode === 'cash') {
      await cashMovementsService.record(shop_id, 'in', input.total, `Vente comptant #${order_id.slice(-6)}`, order_id);
    } else if (input.customer_id) {
      await customersService.adjustDebt(shop_id, input.customer_id, input.total);
    }

    return order;
  }
}

export const ordersService = new MockOrdersService();
