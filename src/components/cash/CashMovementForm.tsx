import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { OnceActions } from '../ui/OnceActions';
import { usePendingOperation } from '../../hooks/usePendingOperation';
import type { CashInput } from '../../store/cashStore';
import type { CashMovementType } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSubmit: (type: CashMovementType, amount: number, reason: string) => Promise<void>;
}

export function CashMovementForm({ open, onClose, onSubmit }: Props) {
  const operation = usePendingOperation<CashInput>('cash');
  const { pending } = operation;
  const [type, setType] = useState<CashMovementType>(pending?.type ?? 'out');
  const [amount, setAmount] = useState(pending ? String(pending.amount) : '');
  const [reason, setReason] = useState(pending?.reason ?? '');

  function reset() {
    setType('out');
    setAmount('');
    setReason('');
    operation.clearError();
  }

  async function send(action: typeof operation.run) {
    const amt = Number(amount);
    if (!amt || amt <= 0 || !reason.trim()) return;
    if (await action(() => onSubmit(type, amt, reason.trim()))) {
      reset();
      onClose();
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!pending) reset();
        onClose();
      }}
      title="Mouvement de caisse"
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setType('in')}
            disabled={!!pending}
            className={`tap-scale py-3 rounded-2xl border-2 font-semibold text-sm ${
              type === 'in' ? 'border-[var(--color-cash-in)] bg-[var(--color-cash-in-soft)] text-[var(--color-cash-in)]' : 'border-transparent bg-black/[0.03] text-[var(--color-ink-soft)]'
            }`}
          >
            Entrée
          </button>
          <button
            onClick={() => setType('out')}
            disabled={!!pending}
            className={`tap-scale py-3 rounded-2xl border-2 font-semibold text-sm ${
              type === 'out' ? 'border-[var(--color-cash-out)] bg-[var(--color-cash-out-soft)] text-[var(--color-cash-out)]' : 'border-transparent bg-black/[0.03] text-[var(--color-ink-soft)]'
            }`}
          >
            Sortie
          </button>
        </div>
        <Input label="Montant (FCFA)" type="number" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={!!pending} autoFocus />
        <Input
          label="Motif"
          placeholder={type === 'out' ? 'Ex: Achat fournisseur, retrait…' : 'Ex: Apport personnel…'}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={!!pending}
        />
        <OnceActions
          {...operation}
          label="Enregistrer"
          disabled={!amount || !reason.trim()}
          onSubmit={() => send(operation.run)}
          onModify={() => send(operation.modify)}
        />
      </div>
    </Modal>
  );
}
