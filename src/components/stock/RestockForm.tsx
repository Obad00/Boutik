import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { OnceActions } from '../ui/OnceActions';
import { usePendingOperation } from '../../hooks/usePendingOperation';
import type { Product } from '../../types';
import { UNIT_LABELS } from '../../types';
import { formatQuantity } from '../../lib/quantity';

interface Props {
  product: Product | null;
  onClose: () => void;
  onSubmit: (productId: string, quantity: number, cost?: number) => Promise<void>;
}

export function RestockForm({ product, onClose, onSubmit }: Props) {
  const operation = usePendingOperation<{ quantity: number }>(`restock:${product?.id}`);
  const { pending } = operation;
  const [quantity, setQuantity] = useState(pending ? String(pending.quantity) : '');
  const [cost, setCost] = useState('');

  if (!product) return null;

  async function send(action: typeof operation.run) {
    const qty = Number(quantity);
    if (!qty || qty <= 0) return;
    if (await action(() => onSubmit(product!.id, qty, cost ? Number(cost) : undefined))) onClose();
  }

  return (
    <Modal open={!!product} onClose={onClose} title={`Réapprovisionner — ${product.name}`}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[var(--color-ink-soft)]">
          Stock actuel : <span className="font-semibold text-[var(--color-ink)]">{formatQuantity(product.stock_quantity)} {UNIT_LABELS[product.unit]}</span>
        </p>
        <Input
          label={`Quantité ajoutée (${UNIT_LABELS[product.unit]})`}
          type="number"
          inputMode="decimal"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          disabled={!!pending}
          autoFocus
        />
        <Input
          label="Coût d'achat total (optionnel)"
          type="number"
          inputMode="decimal"
          value={cost}
          onChange={(e) => setCost(e.target.value)}
        />
        <OnceActions
          {...operation}
          label="Ajouter au stock"
          disabled={!quantity}
          onSubmit={() => send(operation.run)}
          onModify={() => send(operation.modify)}
        />
      </div>
    </Modal>
  );
}
