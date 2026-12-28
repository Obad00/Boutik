import { AlertTriangle, Ban, Plus } from 'lucide-react';
import type { Product } from '../../types';
import { formatFCFA } from '../../lib/currency';
import { formatQuantity, unitLabel } from '../../lib/quantity';

interface Props {
  products: Product[];
  /** Quantité déjà au panier, par article. */
  inCart: Record<string, number>;
  onAdd: (product: Product) => void;
}

export function ProductGrid({ products, inCart, onAdd }: Props) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5 sm:gap-3">
      {products.map((p) => {
        const outOfStock = p.stock_quantity <= 0;
        const low = !outOfStock && p.stock_quantity <= p.stock_alert_threshold;
        const chosen = inCart[p.id] ?? 0;
        return (
          <button
            key={p.id}
            onClick={() => !outOfStock && onAdd(p)}
            disabled={outOfStock}
            className={`tap-scale min-h-32 text-left rounded-2xl border p-3 flex flex-col touch-manipulation select-none ${
              outOfStock
                ? 'bg-transparent border-dashed border-[var(--color-border-strong)]'
                : chosen
                  ? 'bg-[var(--color-surface)] border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] active:bg-[var(--color-accent-soft)]'
            }`}
          >
            <span className={`text-sm font-medium leading-snug line-clamp-2 break-words ${outOfStock ? 'text-[var(--color-ink-soft)]' : ''}`}>
              {p.name}
            </span>
            <span className={`mt-1 font-mono-num font-bold text-lg leading-tight ${outOfStock ? 'text-[var(--color-ink-soft)]' : ''}`}>
              {formatFCFA(p.price_sell)}
            </span>
            <span className="mt-auto pt-2 w-full flex items-end justify-between gap-2">
              <span
                className={`flex items-center gap-1 min-w-0 min-h-8 text-xs ${
                  outOfStock
                    ? 'text-[var(--color-cash-out)] font-semibold'
                    : low
                      ? 'text-[var(--color-warning)] font-semibold'
                      : 'text-[var(--color-ink-soft)]'
                }`}
              >
                {outOfStock && <Ban size={14} className="shrink-0" aria-hidden="true" />}
                {low && <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />}
                {outOfStock ? 'Rupture de stock' : `${low ? 'Reste ' : ''}${formatQuantity(p.stock_quantity)} ${unitLabel(p.unit, p.stock_quantity)}`}
              </span>
              {!outOfStock && (
                <span
                  className={`shrink-0 min-w-8 h-8 rounded-lg px-1.5 flex items-center justify-center font-mono-num font-bold text-sm ${
                    chosen ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-accent-soft)] text-[var(--color-primary)]'
                  }`}
                >
                  {chosen ? (
                    <>
                      <span className="sr-only">Au panier : </span>
                      {formatQuantity(chosen)}
                    </>
                  ) : (
                    <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
                  )}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
