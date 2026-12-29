import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { OnceActions } from '../ui/OnceActions';
import { usePendingOperation } from '../../hooks/usePendingOperation';
import type { Customer } from '../../types';
import { formatFCFA } from '../../lib/currency';

interface Props {
  customer: Customer | null;
  onClose: () => void;
  onSubmit: (customerId: string, customerName: string, amount: number) => Promise<void>;
}

export function CreditPaymentForm({ customer, onClose, onSubmit }: Props) {
  const operation = usePendingOperation<{ amount: number }>(`repayment:${customer?.id}`);
  const { pending } = operation;
  const [amount, setAmount] = useState(pending ? String(pending.amount) : '');

  if (!customer) return null;

  async function send(action: typeof operation.run) {
    const amt = Number(amount);
    if (!amt || amt <= 0) return;
    if (await action(() => onSubmit(customer!.id, customer!.name, amt))) onClose();
  }

  return (
    <Modal open={!!customer} onClose={onClose} title={`Remboursement — ${customer.name}`}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[var(--color-ink-soft)]">
          Dette actuelle : <span className="font-semibold text-[var(--color-credit)]">{formatFCFA(customer.current_debt)}</span>
        </p>
        <Input label="Montant remboursé (FCFA)" type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={!!pending} autoFocus />
        {!pending && (
          <button onClick={() => setAmount(String(customer.current_debt))} className="min-h-11 text-sm font-semibold text-[var(--color-accent)] self-start">
            Tout rembourser ({formatFCFA(customer.current_debt)})
          </button>
        )}
        <OnceActions
          {...operation}
          label="Enregistrer le remboursement"
          disabled={!amount}
          onSubmit={() => send(operation.run)}
          onModify={() => send(operation.modify)}
        />
      </div>
    </Modal>
  );
}
