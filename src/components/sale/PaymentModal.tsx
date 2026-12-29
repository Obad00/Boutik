import { useState } from 'react';
import { ArrowLeft, Check, HandCoins, UserPlus, Wallet } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Notice } from '../ui/Notice';
import { Select } from '../ui/Select';
import type { Customer, PaymentMode } from '../../types';
import type { CreateOrderInput } from '../../services/interfaces';
import { formatFCFA } from '../../lib/currency';

export type SaleCustomer = { id?: string; name: string; phone?: string; confirmed?: boolean };

interface PriceChange {
  product_id: string;
  product_name: string;
  old_price: number;
  new_price: number;
}

/** Refus à trancher par le boutiquier. Dans tous les cas, rien n'est encore enregistré. */
export type SaleIssue =
  | { kind: 'prices'; changes: PriceChange[]; total: number }
  | { kind: 'customer'; matches: { id: string; name: string; phone?: string | null }[] }
  | { kind: 'message'; text: string };

interface Props {
  open: boolean;
  onClose: () => void;
  total: number;
  customers: Customer[];
  onConfirm: (mode: PaymentMode, customer?: SaleCustomer) => void;
  isSubmitting: boolean;
  /** Vente partie sans réponse sûre : l'écran reste figé dessus. */
  pending?: CreateOrderInput;
  isUnconfirmed: boolean;
  issue: SaleIssue | null;
  onRetry: () => void;
  onModify: () => void;
  /** Reprend la vente aux prix du serveur. */
  onAcceptPrices: (mode: PaymentMode, customer?: SaleCustomer) => void;
}

export function PaymentModal({
  open,
  onClose,
  total,
  customers,
  onConfirm,
  isSubmitting,
  pending,
  isUnconfirmed,
  issue,
  onRetry,
  onModify,
  onAcceptPrices,
}: Props) {
  const [mode, setMode] = useState<PaymentMode>(pending?.payment_mode ?? 'cash');
  const [customerId, setCustomerId] = useState<string>(pending?.customer_id ?? '');
  const [newName, setNewName] = useState(pending?.new_customer?.name ?? '');
  const [newPhone, setNewPhone] = useState(pending?.new_customer?.phone ?? '');
  const [creatingNew, setCreatingNew] = useState(!!pending?.new_customer);
  // Le boutiquier a répondu « c'est une autre personne » : ne pas lui reposer la question.
  const [isOtherPerson, setIsOtherPerson] = useState(pending?.new_customer?.confirmed ?? false);

  function reset() {
    setMode('cash');
    setCustomerId('');
    setNewName('');
    setNewPhone('');
    setCreatingNew(false);
    setIsOtherPerson(false);
  }

  function handleClose() {
    if (!pending) reset();
    onClose();
  }

  function submit(send: typeof onConfirm) {
    if (mode === 'cash') {
      send('cash');
      return;
    }
    if (creatingNew) {
      if (!newName.trim()) return;
      send('credit', { name: newName.trim(), phone: newPhone.trim() || undefined, confirmed: isOtherPerson || undefined });
    } else {
      const customer = customers.find((c) => c.id === customerId);
      if (!customer) return;
      send('credit', { id: customer.id, name: customer.name });
    }
  }

  function chooseExisting(match: { id: string; name: string }) {
    setCreatingNew(false);
    setCustomerId(match.id);
    onConfirm('credit', { id: match.id, name: match.name });
  }

  function createAnyway() {
    setIsOtherPerson(true);
    onConfirm('credit', { name: newName.trim(), phone: newPhone.trim() || undefined, confirmed: true });
  }

  const canConfirm = mode === 'cash' || (creatingNew ? newName.trim().length > 0 : customerId.length > 0);
  const prices = issue?.kind === 'prices' ? issue : null;
  const isLocked = !!pending;
  const amount = pending?.total ?? prices?.total ?? total;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Encaisser la vente"
      footer={
        <div className="flex flex-col gap-3">
          {isUnconfirmed && (
            <Notice>
              <p className="font-semibold">Vente non confirmée</p>
              <p>Ton panier est gardé. Vérifie ton réseau et réessaie : la vente ne sera pas comptée deux fois.</p>
            </Notice>
          )}
          {issue?.kind === 'message' && <Notice>{issue.text}</Notice>}
          {prices && (
            <Notice>
              <p className="font-semibold">{prices.changes.length > 1 ? 'Des prix ont changé' : 'Le prix a changé'}. Rien n'est enregistré.</p>
              <ul className="mt-1 max-h-32 overflow-y-auto flex flex-col gap-1">
                {prices.changes.map((c) => (
                  <li key={c.product_id} className="flex flex-wrap justify-between gap-x-3">
                    <span className="min-w-0 break-words">{c.product_name}</span>
                    <span className="font-mono-num whitespace-nowrap">
                      {formatFCFA(c.old_price)} → <strong>{formatFCFA(c.new_price)}</strong>
                    </span>
                  </li>
                ))}
              </ul>
            </Notice>
          )}
          {issue?.kind === 'customer' ? (
            <>
              <Notice>
                <p className="font-semibold">Tu as déjà un client qui lui ressemble.</p>
                <p>Est-ce la même personne ? Rien n'est encore enregistré.</p>
              </Notice>
              {issue.matches.map((c) => (
                <Button key={c.id} fullWidth onClick={() => chooseExisting(c)} disabled={isSubmitting}>
                  Oui, c'est {c.name}
                  {c.phone ? ` (${c.phone})` : ''}
                </Button>
              ))}
              <Button variant="secondary" fullWidth onClick={createAnyway} disabled={isSubmitting}>
                Non, c'est une autre personne
              </Button>
            </>
          ) : (
            <Button
              size="lg"
              fullWidth
              onClick={isUnconfirmed ? onRetry : () => submit(prices ? onAcceptPrices : onConfirm)}
              disabled={isSubmitting || (!isLocked && !canConfirm)}
            >
              {isSubmitting
                ? 'Traitement…'
                : isUnconfirmed
                  ? 'Réessayer'
                  : prices
                    ? `Valider à ${formatFCFA(prices.total)}`
                    : 'Valider la vente'}
            </Button>
          )}
          {isUnconfirmed && (
            <Button variant="ghost" fullWidth onClick={onModify} disabled={isSubmitting}>
              Modifier la vente
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="text-center">
          <p className="text-sm text-[var(--color-ink-soft)] mb-1">Montant à encaisser</p>
          <p className="font-display font-bold text-4xl font-mono-num whitespace-nowrap">{formatFCFA(amount)}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMode('cash')}
            disabled={isLocked || isSubmitting}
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
            disabled={isLocked || isSubmitting}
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
                <Select id="sale-customer" label="Client" value={customerId} onChange={(e) => setCustomerId(e.target.value)} disabled={isLocked}>
                  <option value="">Sélectionner un client…</option>
                  {/* App rouverte sans réseau : la liste est vide, mais la vente figée garde le nom de son client. */}
                  {pending?.customer_id && !customers.some((c) => c.id === pending.customer_id) && (
                    <option value={pending.customer_id}>{pending.customer_name}</option>
                  )}
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `— ${c.phone}` : ''}
                    </option>
                  ))}
                </Select>
                <button
                  onClick={() => setCreatingNew(true)}
                  hidden={isLocked}
                  className="tap-scale min-h-11 flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)] self-start"
                >
                  <UserPlus size={16} /> Nouveau client
                </button>
              </>
            ) : (
              <>
                <Input
                  label="Nom du client"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setIsOtherPerson(false);
                  }}
                  disabled={isLocked}
                  autoFocus
                />
                <Input
                  label="Téléphone (optionnel)"
                  value={newPhone}
                  onChange={(e) => {
                    setNewPhone(e.target.value);
                    setIsOtherPerson(false);
                  }}
                  disabled={isLocked}
                  type="tel"
                />
                <button
                  onClick={() => setCreatingNew(false)}
                  hidden={isLocked}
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
