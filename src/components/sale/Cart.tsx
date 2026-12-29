import { ShoppingBag, Trash2 } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import { QuantitySelector } from './QuantitySelector';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { formatFCFA } from '../../lib/currency';
import { formatQuantity, unitLabel } from '../../lib/quantity';
import { lineTotal } from '../../lib/money';
import { usePendingStore } from '../../store/pendingStore';
import type { CartLine, ProductUnit } from '../../types';

const isTooSmall = (line: CartLine) => line.unit_price > 0 && lineTotal(line.unit_price, line.quantity) === 0;

export function Cart({ onCheckout }: { onCheckout: () => void }) {
  const lines = useCartStore((s) => s.lines);
  const increment = useCartStore((s) => s.incrementLine);
  const decrement = useCartStore((s) => s.decrementLine);
  const setQuantity = useCartStore((s) => s.setQuantity);
  // Vente partie sans confirmation : le panier ne bouge plus tant qu'elle n'est pas réglée.
  const isLocked = usePendingStore((s) => 'sale' in s.items);
  const removeLine = useCartStore((s) => s.removeLine);
  const total = useCartStore((s) => s.total());

  if (lines.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag size={24} />}
        title="Panier vide"
        subtitle="Touchez un article pour commencer une vente."
      />
    );
  }

  return (
    <div className="flex flex-col h-full">
      <ul className="flex-1 min-h-0 overflow-y-auto flex flex-col divide-y divide-[var(--color-border)]">
        {lines.map((line) => (
          <li key={line.product_id} className="py-3 first:pt-0 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-sm leading-snug line-clamp-2 break-words">{line.product_name}</p>
                <p className="font-mono-num text-xs text-[var(--color-ink-soft)] mt-0.5">
                  {formatFCFA(line.unit_price)} / {unitLabel(line.unit as ProductUnit)}
                </p>
              </div>
              <p className="font-mono-num font-bold text-base whitespace-nowrap">{formatFCFA(lineTotal(line.unit_price, line.quantity))}</p>
            </div>
            {isLocked ? (
              <p className="text-sm text-[var(--color-ink-soft)]">
                {formatQuantity(line.quantity)} {unitLabel(line.unit as ProductUnit, line.quantity)}
              </p>
            ) : (
              <div className="flex items-start justify-between">
                <QuantitySelector
                  quantity={line.quantity}
                  max={line.stock_available}
                  isTooSmall={isTooSmall(line)}
                  unit={line.unit as ProductUnit}
                  label={line.product_name}
                  onIncrement={() => increment(line.product_id)}
                  onDecrement={() => decrement(line.product_id)}
                  onChange={(quantity) => setQuantity(line.product_id, quantity)}
                />
                <button
                  type="button"
                  onClick={() => removeLine(line.product_id)}
                  className="tap-scale w-11 h-11 rounded-xl flex items-center justify-center text-[var(--color-cash-out)] hover:bg-[var(--color-cash-out-soft)]"
                  aria-label={`Retirer ${line.product_name}`}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <div className="pt-4 border-t border-[var(--color-border)] flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-medium text-[var(--color-ink-soft)]">Total</span>
          <span className="font-display font-bold text-3xl font-mono-num whitespace-nowrap">{formatFCFA(total)}</span>
        </div>
        <Button size="lg" fullWidth onClick={onCheckout} disabled={!isLocked && lines.some(isTooSmall)}>
          {isLocked ? 'Vente à confirmer' : 'Encaisser'}
        </Button>
      </div>
    </div>
  );
}
