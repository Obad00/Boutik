import type { ICreditPaymentsService } from '../interfaces';
import type { CreditPayment } from '../../types';
import { formatFCFA } from '../../lib/currency';
import { ServiceError } from '../errors';
import { db, once, uid, nowISO } from './db';
import { customersService } from './customers.service';
import { cashMovementsService } from './cash-movements.service';

const delay = (ms = 100) => new Promise((r) => setTimeout(r, ms));

class MockCreditPaymentsService implements ICreditPaymentsService {
  async list(shop_id: string): Promise<CreditPayment[]> {
    await delay();
    return db.creditPayments
      .filter((p) => p.shop_id === shop_id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async listByCustomer(shop_id: string, customer_id: string): Promise<CreditPayment[]> {
    await delay();
    return db.creditPayments
      .filter((p) => p.shop_id === shop_id && p.customer_id === customer_id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async record(
    shop_id: string,
    customer_id: string,
    customer_name: string,
    amount: number,
    request_id: string
  ): Promise<CreditPayment> {
    return once(request_id, () => this.add(shop_id, customer_id, customer_name, amount));
  }

  private async add(shop_id: string, customer_id: string, customer_name: string, amount: number): Promise<CreditPayment> {
    await delay();
    const debt = db.customers.find((c) => c.shop_id === shop_id && c.id === customer_id)?.current_debt ?? 0;
    if (amount > debt) {
      throw new ServiceError(debt > 0 ? `Ce client doit ${formatFCFA(debt)}.` : 'Ce client ne doit rien.', 409, { code: 'debt_exceeded' });
    }
    const payment: CreditPayment = {
      id: uid('crpay'),
      shop_id,
      customer_id,
      customer_name,
      amount,
      created_at: nowISO(),
    };
    db.creditPayments.push(payment);
    // Réduit la dette du client et ajoute l'argent à la caisse du jour
    await customersService.adjustDebt(shop_id, customer_id, -amount);
    await cashMovementsService.record(shop_id, 'in', amount, `Remboursement crédit — ${customer_name}`);
    return payment;
  }
}

export const creditPaymentsService = new MockCreditPaymentsService();
