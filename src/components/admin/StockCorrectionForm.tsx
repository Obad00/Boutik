import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { OnceActions } from '../ui/OnceActions';
import { ReasonField } from '../ui/ReasonField';
import { usePendingOperation } from '../../hooks/usePendingOperation';
import { formatQuantity, unitLabel } from '../../lib/quantity';
import type { Product, StockCorrectionInput } from '../../types';

interface Props {
  /** Toujours l'article à jour : son stock sert à savoir s'il a changé pendant la saisie. */
  product: Product;
  onClose: () => void;
  onSubmit: (input: StockCorrectionInput) => Promise<void>;
}

export function StockCorrectionForm({ product, onClose, onSubmit }: Props) {
  const operation = usePendingOperation<StockCorrectionInput>(`correction:${product.id}`);
  const { pending } = operation;
  const [stock, setStock] = useState(pending ? String(pending.new_stock) : '');
  const [reason, setReason] = useState(pending?.reason ?? '');

  const newStock = Number(stock);
  const isValid = stock !== '' && newStock >= 0 && newStock !== product.stock_quantity && !!reason.trim();

  async function send(action: typeof operation.run) {
    const input = { new_stock: newStock, expected_stock: product.stock_quantity, reason: reason.trim() };
    if (await action(() => onSubmit(input))) onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Corriger le stock"
      footer={
        <OnceActions
          {...operation}
          label="Enregistrer la correction"
          disabled={!pending && !isValid}
          onSubmit={() => send(operation.run)}
          onModify={() => send(operation.modify)}
        />
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <p className="font-semibold break-words">{product.name}</p>
          <p className="text-sm text-[var(--color-ink-soft)]">
            Stock dans l'app :{' '}
            <strong className="text-[var(--color-ink)]">
              {formatQuantity(product.stock_quantity)} {unitLabel(product.unit, product.stock_quantity)}
            </strong>
          </p>
        </div>
        <Input
          id="correct-stock"
          label={`Stock compté (${unitLabel(product.unit)})`}
          type="number"
          inputMode="decimal"
          min={0}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          disabled={!!pending}
        />
        <ReasonField
          id="correct-reason"
          choices={['Inventaire', 'Casse', 'Périmé', 'Perte ou vol']}
          value={reason}
          onChange={setReason}
          disabled={!!pending}
        />
      </div>
    </Modal>
  );
}
