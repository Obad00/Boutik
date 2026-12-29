import { useEffect, useMemo, useState } from 'react';
import { Ban, Wallet, HandCoins, History as HistoryIcon } from 'lucide-react';
import { useShop } from '../hooks/useShop';
import { useOrdersStore } from '../store/ordersStore';
import { usePendingStore } from '../store/pendingStore';
import { useAdminAccessStore } from '../store/adminAccessStore';
import { authService } from '../services/client';
import { CancelSaleForm } from '../components/sale/CancelSaleForm';
import { formatFCFA } from '../lib/currency';
import { salesSummary } from '../lib/sales';
import { formatQuantity } from '../lib/quantity';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';

type FilterMode = 'all' | 'cash' | 'credit';

export function SalesHistoryPage() {
  const { shop_id } = useShop();
  const orders = useOrdersStore((s) => s.orders);
  const fetchAll = useOrdersStore((s) => s.fetchAll);
  const cancelOrder = useOrdersStore((s) => s.cancelOrder);
  const pendingItems = usePendingStore((s) => s.items);

  const [dateFilter, setDateFilter] = useState(new Date().toISOString().slice(0, 10));
  const [modeFilter, setModeFilter] = useState<FilterMode>('all');
  const [showAllDates, setShowAllDates] = useState(false);
  const [cancelingId, setCancelingId] = useState<string | null>(null);

  useEffect(() => {
    if (shop_id) fetchAll(shop_id);
  }, [shop_id, fetchAll]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const matchesDate = showAllDates || o.created_at.slice(0, 10) === dateFilter;
      const matchesMode = modeFilter === 'all' || o.payment_mode === modeFilter;
      return matchesDate && matchesMode;
    });
  }, [orders, dateFilter, modeFilter, showAllDates]);

  const summary = salesSummary(filtered);
  const canceling = orders.find((o) => o.id === cancelingId);

  async function handleCancel(pin: string, reason: string) {
    // Le PIN est vérifié à chaque annulation, puis l'accès admin est refermé, sauf si l'espace admin est ouvert.
    await authService.verifyAdminPin(pin);
    try {
      await cancelOrder(shop_id!, canceling!.id, reason);
    } finally {
      if (useAdminAccessStore.getState().status === 'closed') authService.closeAdminAccess();
    }
  }

  return (
    <div className="px-4 md:px-6 pt-4 md:pt-6 pb-4 max-w-2xl mx-auto flex flex-col gap-4">
      <h1 className="font-display font-bold text-xl">Historique des ventes</h1>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              setShowAllDates(false);
            }}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[var(--color-surface)] shadow-[0_2px_12px_-4px_rgba(19,26,44,0.08)] border border-transparent focus:border-[var(--color-accent)] focus:outline-none text-sm"
          />
          <button
            onClick={() => setShowAllDates((v) => !v)}
            className={`tap-scale px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
              showAllDates ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-ink-soft)]'
            }`}
          >
            Toutes dates
          </button>
        </div>

        <div className="flex gap-2">
          {(['all', 'cash', 'credit'] as FilterMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setModeFilter(m)}
              className={`tap-scale px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                modeFilter === m ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-ink-soft)]'
              }`}
            >
              {m === 'all' ? 'Tous' : m === 'cash' ? 'Comptant' : 'Crédit'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between bg-black/[0.03] rounded-2xl px-4 py-3">
        <span className="text-sm font-medium text-[var(--color-ink-soft)]">
          {summary.count} vente{summary.count > 1 ? 's' : ''}
          {summary.canceled > 0 && ` · ${summary.canceled} annulée${summary.canceled > 1 ? 's' : ''}`}
        </span>
        <span className="font-mono-num font-bold">{formatFCFA(summary.total)}</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<HistoryIcon size={22} />} title="Aucune vente" subtitle="Aucune vente ne correspond à ces filtres." />
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((o) => (
            <div key={o.id} className="bg-[var(--color-surface)] rounded-2xl p-4 shadow-[0_2px_12px_-4px_rgba(19,26,44,0.08)]">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-[var(--color-ink-faint)]">
                  {new Date(o.created_at).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </p>
                {o.canceled_at ? (
                  <Badge tone="danger">
                    <Ban size={11} /> Annulée
                  </Badge>
                ) : o.payment_mode === 'cash' ? (
                  <Badge tone="success">
                    <Wallet size={11} /> Comptant
                  </Badge>
                ) : (
                  <Badge tone="credit">
                    <HandCoins size={11} /> Crédit
                  </Badge>
                )}
              </div>
              {o.customer_name && <p className="font-semibold text-sm mb-0.5 break-words">{o.customer_name}</p>}
              <p className="text-sm text-[var(--color-ink-soft)] mb-2 truncate">
                {o.items.map((i) => `${formatQuantity(i.quantity)}x ${i.product_name}`).join(', ')}
              </p>
              <div className="flex items-center justify-between gap-3">
                <p className={`font-mono-num font-bold text-lg ${o.canceled_at ? 'line-through text-[var(--color-ink-faint)]' : ''}`}>{formatFCFA(o.total)}</p>
                {!o.canceled_at && (
                  <button
                    type="button"
                    onClick={() => setCancelingId(o.id)}
                    className="tap-scale min-h-11 -my-2 -mr-2 px-3 rounded-xl text-sm font-semibold text-[var(--color-cash-out)]"
                  >
                    {pendingItems[`cancel:${o.id}`] ? 'Annulation à confirmer' : 'Annuler la vente'}
                  </button>
                )}
              </div>
              {o.canceled_at && (
                <p className="text-sm text-[var(--color-ink-soft)] mt-1 break-words">
                  Annulée le{' '}
                  {new Date(o.canceled_at).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} :{' '}
                  {o.cancel_reason}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {canceling && <CancelSaleForm key={canceling.id} order={canceling} onClose={() => setCancelingId(null)} onSubmit={handleCancel} />}
    </div>
  );
}
