import { useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, Check, HandCoins, UserPlus, Wallet } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import type { Customer, PaymentMode } from '../../types';
import { formatFCFA } from '../../lib/currency';

interface Props {
  open: boolean;
  onClose: () => void;
  total: number;
  customers: Customer[];
  onConfirm: (mode: PaymentMode, customer?: { id?: string; name: string; phone?: string }) => void;
  isSubmitting?: boolean;
  /** Message au-dessus du bouton. Prévu pour « Vente non confirmée » (lot 3). */
  notice?: ReactNode;
}

export function PaymentModal({ open, onClose, total, customers, onConfirm, isSubmitting, notice }: Props) {
  const [mode, setMode] = useState<PaymentMode>('cash');
  const [customerId, setCustomerId] = useState<string>('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [creatingNew, setCreatingNew] = useState(false);

  function reset() {
    setMode('cash');
    setCustomerId('');
    setNewName('');
    setNewPhone('');
    setCreatingNew(false);
  }

  function handleClose() {
    reset();
    onClose();
  }

  function handleConfirm() {
    if (mode === 'cash') {
      onConfirm('cash');
      return;
    }
    if (creatingNew) {
      if (!newName.trim()) return;
      onConfirm('credit', { name: newName.trim(), phone: newPhone.trim() || undefined });
    } else {
      const customer = customers.find((c) => c.id === customerId);
      if (!customer) return;
      onConfirm('credit', { id: customer.id, name: customer.name });
    }
  }

  const canConfirm = mode === 'cash' || (creatingNew ? newName.trim().length > 0 : customerId.length > 0);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Encaisser la vente"
      footer={
        <div className="flex flex-col gap-3">
          {notice && (
            <div role="alert" className="flex gap-2.5 rounded-xl bg-[var(--color-warning-soft)] p-3 text-sm">
              <AlertTriangle size={20} className="shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
              <div className="min-w-0">{notice}</div>
            </div>
          )}
          <Button size="lg" fullWidth onClick={handleConfirm} disabled={!canConfirm || isSubmitting}>
            {isSubmitting ? 'Traitement…' : 'Valider la vente'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="text-center">
          <p className="text-sm text-[var(--color-ink-soft)] mb-1">Montant à encaisser</p>
          <p className="font-display font-bold text-4xl font-mono-num whitespace-nowrap">{formatFCFA(total)}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode('cash')}
            aria-pressed={mode === 'cash'}
            className={`tap-scale relative flex flex-col items-center justify-center gap-2 min-h-24 rounded-2xl border-2 ${
              mode === 'cash' ? 'border-[var(--color-cash-in)] bg-[var(--color-cash-in-soft)]' : 'border-[var(--color-border)]'
            }`}
          >
            {mode === 'cash' && (
              <Check size={18} strokeWidth={3} className="absolute top-2 right-2 text-[var(--color-cash-in)]" aria-hidden="true" />
            )}
            <Wallet size={24} className="text-[var(--color-cash-in)]" aria-hidden="true" />
            <span className="font-semibold text-[15px]">Comptant</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('credit')}
            aria-pressed={mode === 'credit'}
            className={`tap-scale relative flex flex-col items-center justify-center gap-2 min-h-24 rounded-2xl border-2 ${
              mode === 'credit' ? 'border-[var(--color-credit)] bg-[var(--color-credit-soft)]' : 'border-[var(--color-border)]'
            }`}
          >
            {mode === 'credit' && (
              <Check size={18} strokeWidth={3} className="absolute top-2 right-2 text-[var(--color-credit)]" aria-hidden="true" />
            )}
            <HandCoins size={24} className="text-[var(--color-credit)]" aria-hidden="true" />
            <span className="font-semibold text-[15px]">Crédit (ardoise)</span>
          </button>
        </div>

        {mode === 'credit' && (
          <div className="flex flex-col gap-3">
            {!creatingNew ? (
              <>
                <Select id="sale-customer" label="Client" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  <option value="">Sélectionner un client…</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `— ${c.phone}` : ''}
                    </option>
                  ))}
                </Select>
                <button
                  onClick={() => setCreatingNew(true)}
                  className="tap-scale min-h-11 flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)] self-start"
                >
                  <UserPlus size={16} /> Nouveau client
                </button>
              </>
            ) : (
              <>
                <Input label="Nom du client" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus />
                <Input
                  label="Téléphone (optionnel)"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  type="tel"
                />
                <button
                  onClick={() => setCreatingNew(false)}
                  className="tap-scale min-h-11 flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)] self-start"
                >
                  <ArrowLeft size={16} aria-hidden="true" /> Choisir un client existant
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
