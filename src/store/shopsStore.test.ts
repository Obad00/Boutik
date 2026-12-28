import { beforeEach, describe, expect, it, vi } from 'vitest';

const service = vi.hoisted(() => ({ list: vi.fn(), getCode: vi.fn(), create: vi.fn() }));
vi.mock('../services/client', () => ({ shopsService: service }));

import { useShopsStore } from './shopsStore';

const shop = { id: 'shop_1', name: 'Boutique Fictive', is_active: true };

describe('liste des boutiques', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    service.getCode.mockResolvedValue('FICTIF');
    useShopsStore.setState({ shops: [], isLoading: false, error: false });
  });

  it('signale un chargement raté au lieu de laisser croire à une liste vide', async () => {
    service.list.mockRejectedValue(new TypeError('réseau'));
    await useShopsStore.getState().fetchAll();
    expect(useShopsStore.getState()).toMatchObject({ error: true, isLoading: false, shops: [] });
  });

  it('efface le message quand un nouvel essai réussit', async () => {
    useShopsStore.setState({ error: true });
    service.list.mockResolvedValue([shop]);
    await useShopsStore.getState().fetchAll();
    expect(useShopsStore.getState()).toMatchObject({ error: false, isLoading: false });
    expect(useShopsStore.getState().shops).toHaveLength(1);
  });

  it("garde la dernière liste connue et le code d'une boutique créée si l'actualisation échoue", async () => {
    useShopsStore.setState({ shops: [{ ...shop, code: 'FICTIF' }] as never });
    service.create.mockResolvedValue({ code: 'NOUVEAU' });
    service.list.mockRejectedValue(new TypeError('réseau'));
    await expect(useShopsStore.getState().createShop({} as never)).resolves.toMatchObject({ code: 'NOUVEAU' });
    expect(useShopsStore.getState()).toMatchObject({ error: true });
    expect(useShopsStore.getState().shops).toHaveLength(1);
  });
});
