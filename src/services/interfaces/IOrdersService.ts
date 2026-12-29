import type { Order, CartLine, PaymentMode } from '../../types';

export interface CreateOrderInput {
  items: CartLine[];
  /** Total affiché : le serveur recalcule le sien et refuse la vente s'ils diffèrent. */
  total: number;
  payment_mode: PaymentMode;
  customer_id?: string;
  customer_name?: string;
  /** Client créé avec la vente. confirmed : ce n'est pas un client qui lui ressemble. */
  new_customer?: { name: string; phone?: string; confirmed?: boolean };
}

export interface IOrdersService {
  /** Ventes annulées comprises : voir Order.canceled_at. */
  list(shop_id: string): Promise<Order[]>;
  create(shop_id: string, input: CreateOrderInput, request_id: string): Promise<Order>;
  /** Remet le stock, la caisse ou la dette. Demande l'accès admin. */
  cancel(shop_id: string, order_id: string, reason: string, request_id: string): Promise<Order>;
}
