import { beforeEach, expect, test, vi } from 'vitest';

const services = vi.hoisted(() => ({
  ordersService: { list: vi.fn(), cancel: vi.fn() },
  productsService: { list: vi.fn(), correctStock: vi.fn() },
  categoriesService: { list: vi.fn() },
  customersService: { list: vi.fn() },
  creditPaymentsService: { list: vi.fn(), record: vi.fn() },
  requestsService: { release: vi.fn() },
}));
vi.mock('../services/client', () => services);

import { ServiceError, UnconfirmedError } from '../services/errors';
import { useCustomersStore } from './customersStore';
import { useOrdersStore } from './ordersStore';
import { usePendingStore } from './pendingStore';
import { useProductsStore } from './productsStore';

beforeEach(() => {
  vi.clearAllMocks();
  usePendingStore.setState({ shopId: null, items: {}, sending: {} });
  for (const s of [services.ordersService, services.productsService, services.categoriesService, services.customersService, services.creditPaymentsService]) {
    s.list.mockResolvedValue([]);
  }
});

test('une annulation sans réponse repart avec le même numéro et le même motif', async () => {
  services.ordersService.cancel.mockRejectedValueOnce(new TypeError('coupé')).mockResolvedValue({});
  const { cancelOrder } = useOrdersStore.getState();

  await expect(cancelOrder('s', 'o1', 'Erreur de saisie')).rejects.toBeInstanceOf(UnconfirmedError);
  await cancelOrder('s', 'o1', 'Autre motif');

  const [first, second] = services.ordersService.cancel.mock.calls;
  expect(second).toEqual(first);
  expect(first.slice(0, 3)).toEqual(['s', 'o1', 'Erreur de saisie']);
  expect(usePendingStore.getState().items).toEqual({});
});

test('une annulation refusée recharge les ventes : un autre téléphone l\'a peut-être déjà faite', async () => {
  services.ordersService.cancel.mockRejectedValue(new ServiceError('Cette vente est déjà annulée.', 409));

  await expect(useOrdersStore.getState().cancelOrder('s', 'o1', 'x')).rejects.toThrow('déjà annulée');

  expect(services.ordersService.list).toHaveBeenCalled();
});

test('une correction de stock sans réponse repart avec le même numéro', async () => {
  services.productsService.correctStock.mockRejectedValueOnce(new TypeError('coupé')).mockResolvedValue({});
  const input = { new_stock: 38, expected_stock: 40, reason: 'Casse' };

  await expect(useProductsStore.getState().correctStock('s', 'p1', input)).rejects.toBeInstanceOf(UnconfirmedError);
  await useProductsStore.getState().correctStock('s', 'p1', input);

  const [first, second] = services.productsService.correctStock.mock.calls;
  expect(second).toEqual(first);
});

test('un remboursement refusé recharge la vraie dette', async () => {
  services.creditPaymentsService.record.mockRejectedValue(new ServiceError('Ce client doit 3 000 FCFA.', 409));

  await expect(useCustomersStore.getState().recordPayment('s', 'c1', 'Fatou', 5000)).rejects.toThrow('3 000');

  expect(services.customersService.list).toHaveBeenCalled();
});
