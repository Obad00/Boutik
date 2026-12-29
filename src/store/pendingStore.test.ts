import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceError, UnconfirmedError } from '../services/errors';

const release = vi.hoisted(() => vi.fn());
vi.mock('../services/client', () => ({ requestsService: { release } }));

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k),
});

/** Comme si l'app venait d'être fermée puis rouverte. */
async function reopen(shop = 'shop_1') {
  vi.resetModules();
  const { usePendingStore } = await import('./pendingStore');
  const { useCartStore } = await import('./cartStore');
  const errors = await import('../services/errors');
  usePendingStore.getState().open(shop);
  useCartStore.getState().open(shop);
  return { pending: usePendingStore, cart: useCartStore, errors };
}

const rice = { id: 'p1', name: 'Riz', price_sell: 450, stock_quantity: 10, unit: 'kg' } as never;

beforeEach(() => {
  storage.clear();
  release.mockReset();
});

describe('opération envoyée une seule fois', () => {
  it('garde le même numéro et le même contenu après une coupure, même si l’app se ferme', async () => {
    let app = await reopen();
    const send = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(app.pending.getState().sendOnce('sale', { total: 900 }, send)).rejects.toMatchObject({ name: 'UnconfirmedError' });
    const id = send.mock.calls[0][1];

    app = await reopen();
    expect(app.pending.getState().items.sale).toMatchObject({ request_id: id, payload: { total: 900 } });

    const again = vi.fn().mockResolvedValue('vente');
    await expect(app.pending.getState().sendOnce('sale', { total: 1 }, again)).resolves.toBe('vente');
    expect(again).toHaveBeenCalledWith({ total: 900 }, id);
    expect(app.pending.getState().items.sale).toBeUndefined();
    expect((await reopen()).pending.getState().items.sale).toBeUndefined();
  });

  it('est enregistrée sur le téléphone avant de partir : une fermeture pendant l’envoi ne perd rien', async () => {
    const app = await reopen();
    void app.pending.getState().sendOnce('sale', { total: 900 }, () => new Promise(() => {}));
    expect((await reopen()).pending.getState().items.sale).toMatchObject({ payload: { total: 900 } });
  });

  it('un double appui n’envoie qu’une demande', async () => {
    const { pending } = await reopen();
    const send = vi.fn().mockResolvedValue('vente');
    const [a, b] = await Promise.all([pending.getState().sendOnce('sale', {}, send), pending.getState().sendOnce('sale', {}, send)]);
    expect([a, b]).toEqual(['vente', 'vente']);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it.each([400, 404, 409, 422])('un refus %d libère l’opération : rien n’a été enregistré', async (status) => {
    const { pending, errors } = await reopen();
    await expect(pending.getState().sendOnce('sale', {}, () => Promise.reject(new errors.ServiceError('Non', status)))).rejects.toMatchObject({ status });
    expect(pending.getState().items.sale).toBeUndefined();
  });

  it.each([401, 403, 429, 500, 503])('une réponse %d ne dit pas si la vente est passée : elle reste à confirmer', async (status) => {
    const { pending, errors } = await reopen();
    await expect(pending.getState().sendOnce('sale', {}, () => Promise.reject(new errors.ServiceError('Panne', status)))).rejects.toMatchObject({ name: 'UnconfirmedError' });
    expect(pending.getState().items.sale).toBeDefined();
  });

  it('deux opérations de suite ont deux numéros', async () => {
    const { pending } = await reopen();
    const send = vi.fn().mockResolvedValue('ok');
    await pending.getState().sendOnce('cash', {}, send);
    await pending.getState().sendOnce('cash', {}, send);
    expect(send.mock.calls[0][1]).not.toBe(send.mock.calls[1][1]);
    expect(send.mock.calls[0][1]).toMatch(/^[A-Za-z0-9-]{16,64}$/);
  });

  it('ne modifie une opération que si le serveur garantit qu’elle ne passera plus', async () => {
    const { pending } = await reopen();
    const cut = () => pending.getState().sendOnce('sale', {}, () => Promise.reject(new TypeError('réseau'))).catch(() => {});
    await cut();

    release.mockRejectedValueOnce(new TypeError('réseau'));
    await expect(pending.getState().release('sale')).rejects.toThrow();
    expect(pending.getState().items.sale).toBeDefined();

    release.mockResolvedValueOnce(false);
    await expect(pending.getState().release('sale')).resolves.toBe(false);
    expect(pending.getState().items.sale).toBeDefined();

    release.mockResolvedValueOnce(true);
    await expect(pending.getState().release('sale')).resolves.toBe(true);
    expect(pending.getState().items.sale).toBeUndefined();
  });
});

describe('panier gardé', () => {
  it('revient après la fermeture de l’app, jamais dans une autre boutique', async () => {
    const app = await reopen();
    app.cart.getState().addProduct(rice, 1.25);
    expect(app.cart.getState().total()).toBe(563);

    expect((await reopen('shop_2')).cart.getState().lines).toEqual([]);
    const back = await reopen('shop_1');
    expect(back.cart.getState().lines).toMatchObject([{ product_id: 'p1', quantity: 1.25 }]);

    back.cart.getState().clear();
    expect((await reopen('shop_1')).cart.getState().lines).toEqual([]);
  });

  it('additionne les décimales sans reste de calcul', async () => {
    const { cart } = await reopen();
    cart.getState().addProduct(rice, 0.1);
    cart.getState().addProduct(rice, 0.2);
    expect(cart.getState().lines[0].quantity).toBe(0.3);
  });

  it('applique les nouveaux prix confirmés', async () => {
    const { cart } = await reopen();
    cart.getState().addProduct(rice, 2);
    cart.getState().applyPrices([{ product_id: 'p1', new_price: 500 }]);
    expect(cart.getState().total()).toBe(1000);
  });

  it('un stockage bloqué n’empêche pas de vendre', async () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('bloqué'); }, setItem: () => { throw new Error('bloqué'); }, removeItem: () => {} });
    const { cart, pending } = await reopen();
    cart.getState().addProduct(rice, 1);
    await expect(pending.getState().sendOnce('sale', {}, async () => 'ok')).resolves.toBe('ok');
    expect(cart.getState().lines).toHaveLength(1);
  });
});

it('les deux erreurs restent distinctes', () => {
  expect(new UnconfirmedError()).not.toBeInstanceOf(ServiceError);
});
