import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { allowsDecimals, formatQuantity, parseQuantity, unitLabel } from '../../lib/quantity';
import type { ProductUnit } from '../../types';

interface Props {
  quantity: number;
  /** Stock disponible : la quantité ne le dépasse pas. */
  max: number;
  unit: ProductUnit;
  /** Nom de l'article, pour les lecteurs d'écran. */
  label: string;
  /** Ligne à 0 FCFA : le serveur la refuse. */
  isTooSmall: boolean;
  onIncrement: () => void;
  onDecrement: () => void;
  onChange: (quantity: number) => void;
}

export function QuantitySelector({ quantity, max, unit, label, isTooSmall, onIncrement, onDecrement, onChange }: Props) {
  // Texte en cours de frappe (« 0, » n'est pas encore un nombre). null : le champ montre la quantité du panier.
  const [text, setText] = useState<string | null>(null);

  function handleText(value: string) {
    setText(value);
    const typed = parseQuantity(value, unit);
    if (typed !== null) onChange(typed);
  }

  let hint: string | null = null;
  // Reste affiché : sinon, une quantité trop grande serait réduite sans que personne ne le voie.
  if (quantity >= max) hint = `Maximum : ${formatQuantity(max)} en stock`;
  else if (isTooSmall) hint = 'Trop petit : 0 FCFA';
  else if (text && !allowsDecimals(unit) && /[.,]/.test(text)) hint = 'Nombre entier seulement';

  const buttonClass =
    'tap-scale w-11 h-11 shrink-0 rounded-xl bg-[var(--color-accent-soft)] flex items-center justify-center text-[var(--color-primary)]';
  return (
    <div>
      <div className="flex items-center gap-1">
        <button type="button" onClick={onDecrement} aria-label="Diminuer la quantité" className={buttonClass}>
          <Minus size={18} strokeWidth={2.5} />
        </button>
        <label className="w-[4.75rem] h-11 flex flex-col items-center justify-center rounded-xl border border-[var(--color-border-strong)] focus-within:border-[var(--color-primary)] leading-none">
          <input
            type="text"
            inputMode={allowsDecimals(unit) ? 'decimal' : 'numeric'}
            aria-label={`Quantité, ${label}`}
            value={text ?? formatQuantity(quantity)}
            onFocus={(e) => {
              setText(String(quantity).replace('.', ','));
              const input = e.currentTarget;
              requestAnimationFrame(() => input.select());
            }}
            onChange={(e) => handleText(e.target.value)}
            onBlur={() => setText(null)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className="w-full bg-transparent text-center font-mono-num font-bold text-base leading-none focus:outline-none"
          />
          <span className="text-xs text-[var(--color-ink-soft)] mt-0.5">{unitLabel(unit, quantity)}</span>
        </label>
        <button type="button" onClick={onIncrement} aria-label="Augmenter la quantité" className={buttonClass}>
          <Plus size={18} strokeWidth={2.5} />
        </button>
      </div>
      {hint && (
        <p role="status" className="text-xs font-medium text-[var(--color-warning)] mt-1">
          {hint}
        </p>
      )}
    </div>
  );
}
