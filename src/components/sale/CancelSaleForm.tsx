import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { OnceActions } from '../ui/OnceActions';
import { ReasonField } from '../ui/ReasonField';
import { usePendingOperation } from '../../hooks/usePendingOperation';
import { formatFCFA } from '../../lib/currency';
import { formatQuantity } from '../../lib/quantity';
import type { Order } from '../../types';

const WRONG_CUSTOMER = 'Mauvais client';

interface Props {
  order: Order;
  onClose: () => void;
  /** Vérifie le PIN, puis annule. */
  onSubmit: (pin: string, reason: string) => Promise<void>;
}

export function CancelSaleForm({ order, onClose, onSubmit }: Props) {
  const operation = usePendingOperation<{ reason: string }>(`cancel:${order.id}`);
  const { pending } = operation;
  const [reason, setReason] = useState(pending?.reason ?? '');
  // Jamais gardé sur le téléphone : redemandé si l'app se ferme avant la confirmation.
  const [pin, setPin] = useState('');

  async function send(action: typeof operation.run) {
    if (await action(() => onSubmit(pin, reason.trim()))) onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Annuler la vente"
      footer={
        <OnceActions
          {...operation}
          label="Annuler cette vente"
          disabled={!reason.trim() || !pin}
          onSubmit={() => send(operation.run)}
          onModify={() => send(operation.modify)}
        />
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-xl bg-[var(--color-canvas)] border border-[var(--color-border)] p-3.5">
          <p className="font-mono-num font-bold text-xl">{formatFCFA(order.total)}</p>
          <p className="text-sm text-[var(--color-ink-soft)] break-words">
            {order.items.map((i) => `${formatQuantity(i.quantity)} × ${i.product_name}`).join(', ')}
          </p>
        </div>
        <ul className="list-disc pl-5 text-sm flex flex-col gap-1">
          <li>Les articles reviennent en stock.</li>
          {order.payment_mode === 'cash' ? (
            <li>{formatFCFA(order.total)} sortent de la caisse d'aujourd'hui : rends l'argent au client.</li>
          ) : (
            <li>
              La dette de {order.customer_name ?? 'ce client'} baisse de {formatFCFA(order.total)}.
            </li>
          )}
          <li>La vente reste dans l'historique, marquée « Annulée ».</li>
          {reason === WRONG_CUSTOMER && <li>Refais ensuite la vente avec le bon client.</li>}
        </ul>
        <ReasonField
          id="cancel-reason"
          choices={['Erreur de saisie', WRONG_CUSTOMER, 'Article rendu']}
          value={reason}
          onChange={setReason}
          disabled={!!pending}
        />
        <Input
          id="cancel-pin"
          label="Code PIN"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
        />
      </div>
    </Modal>
  );
}
