import { ShoppingBag } from 'lucide-react';
import { useCartStore } from '../../store/cartStore';
import { Cart } from './Cart';
import { Modal } from '../ui/Modal';
import { formatFCFA } from '../../lib/currency';
import { allowsDecimals, formatQuantity } from '../../lib/quantity';
import { usePendingStore } from '../../store/pendingStore';
import type { ProductUnit } from '../../types';

export function CartDrawer({
  open,
  onOpenChange,
  onCheckout,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCheckout: () => void;
}) {
  const lines = useCartStore((s) => s.lines);
  const total = useCartStore((s) => s.total());
  const isLocked = usePendingStore((s) => 'sale' in s.items);
  // 1,5 kg de riz compte pour un article : « 3,5 articles » ne voudrait rien dire.
  const count = lines.reduce((sum, l) => sum + (allowsDecimals(l.unit as ProductUnit) ? 1 : l.quantity), 0);

  return (
    <div className="lg:hidden">
      {/* La barre reste au même endroit, panier vide ou non : les articles ne bougent pas sous le doigt. */}
      <div className="fixed bottom-[calc(3.75rem+1px+env(safe-area-inset-bottom))] inset-x-0 z-30 bg-[var(--color-surface)] border-t border-[var(--color-border)] px-3 py-2">
        {lines.length === 0 ? (
          <p className="h-14 flex items-center justify-center gap-2 text-sm text-[var(--color-ink-soft)]">
            <ShoppingBag size={18} aria-hidden="true" /> Panier vide. Touchez un article.
          </p>
        ) : (
          <div className="flex gap-2 max-w-xl mx-auto">
            <button
              type="button"
              onClick={() => onOpenChange(true)}
              className="tap-scale flex-1 min-w-0 h-14 rounded-xl border border-[var(--color-border-strong)] px-3 flex flex-col items-start justify-center text-left"
            >
              <span className="flex items-center gap-1.5 text-xs text-[var(--color-ink-soft)]">
                <ShoppingBag size={14} aria-hidden="true" /> Voir le panier ({formatQuantity(count)})
              </span>
              <span className="font-mono-num font-bold text-lg leading-tight whitespace-nowrap">{formatFCFA(total)}</span>
            </button>
            <button
              type="button"
              onClick={onCheckout}
              className="tap-scale shrink-0 h-14 px-5 rounded-xl bg-[var(--color-primary)] text-white font-semibold"
            >
              {isLocked ? 'À confirmer' : 'Encaisser'}
            </button>
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => onOpenChange(false)} title="Panier">
        <div className="h-[62vh]">
          <Cart
            onCheckout={() => {
              onOpenChange(false);
              onCheckout();
            }}
          />
        </div>
      </Modal>
    </div>
  );
}
