import { Minus, Plus } from 'lucide-react';
import { formatQuantity } from '../../lib/quantity';

/** La case du milieu a déjà la taille d'un bouton et la place de « 120,75 » : la saisie décimale (lot 3) viendra là. */
export function QuantitySelector({
  quantity,
  onIncrement,
  onDecrement,
  unit,
}: {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  unit?: string;
}) {
  const buttonClass =
    'tap-scale w-11 h-11 shrink-0 rounded-xl bg-[var(--color-accent-soft)] flex items-center justify-center text-[var(--color-primary)]';
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={onDecrement} aria-label="Diminuer la quantité" className={buttonClass}>
        <Minus size={18} strokeWidth={2.5} />
      </button>
      <span className="min-w-[4.25rem] h-11 flex flex-col items-center justify-center leading-none">
        <span className="font-mono-num font-bold text-base">{formatQuantity(quantity)}</span>
        {unit && <span className="text-xs text-[var(--color-ink-soft)] mt-1">{unit}</span>}
      </span>
      <button type="button" onClick={onIncrement} aria-label="Augmenter la quantité" className={buttonClass}>
        <Plus size={18} strokeWidth={2.5} />
      </button>
    </div>
  );
}
