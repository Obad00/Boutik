import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, KeyRound, LogOut, Unlock } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { EventList } from '../security/EventList';
import { shopsService } from '../../services/client';
import { errorMessage } from '../../services/errors';
import { activationMessage } from '../../lib/activationMessage';
import { dayLabel, whenLabel } from '../../lib/security';
import type { ActivationCode, ShopSupport } from '../../services/interfaces';
import type { Shop } from '../../types';

interface Props {
  shop: Shop & { code: string };
  /** Code déjà créé avec une nouvelle boutique. */
  initialCode?: ActivationCode;
  onClose: () => void;
  onChanged: () => void;
}

type Action = 'code' | 'phones' | 'attempts';

const CONFIRM: Record<Action, { text: string; label: string }> = {
  code: { text: "Le code d'activation précédent ne marchera plus. Aucun téléphone n'est déconnecté.", label: 'Créer le code' },
  phones: { text: 'Tous les téléphones de cette boutique devront se reconnecter.', label: 'Tout déconnecter' },
  attempts: { text: "Les essais ratés de cette boutique repartent de zéro. Vérifie d'abord que c'est bien le patron qui demande.", label: 'Débloquer' },
};

export function ShopSecurityModal({ shop, initialCode, onClose, onChanged }: Props) {
  const [support, setSupport] = useState<ShopSupport | null>(null);
  const [code, setCode] = useState(initialCode);
  const [asking, setAsking] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setSupport(await shopsService.getSupport(shop.id));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [shop.id]);

  useEffect(() => void load(), [load]);

  async function run(action: Action) {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      if (action === 'code') {
        setCode(await shopsService.createActivationCode(shop.id));
        setCopied(false);
      } else if (action === 'phones') {
        await shopsService.disconnectPhones(shop.id);
        setDone('Tous les téléphones sont déconnectés.');
      } else {
        await shopsService.resetAttempts(shop.id);
        setDone('Les essais sont débloqués.');
      }
      setAsking(null);
      await load();
      onChanged();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const message =
    code &&
    activationMessage({
      origin: window.location.origin,
      shopName: shop.name,
      shopCode: shop.code,
      activationCode: code.activation_code,
      expiresAt: code.activation_expires_at,
    });

  async function copy() {
    try {
      await navigator.clipboard.writeText(message!);
      setCopied(true);
    } catch {
      setError('Copie impossible. Sélectionne le message et copie-le à la main.');
    }
  }

  return (
    <Modal open onClose={onClose} title={shop.name}>
      <div className="flex flex-col gap-4">
        {support && (
          <div className="text-sm flex flex-col gap-1">
            <p className="font-semibold">
              {support.activated_at ? `Activée le ${dayLabel(support.activated_at)}` : 'Pas encore activée'}
            </p>
            {support.activation_deadline && new Date(support.activation_deadline) > new Date() && (
              <p>À activer avant le {dayLabel(support.activation_deadline)}</p>
            )}
            {!code && support.activation_expires_at && new Date(support.activation_expires_at) > new Date() && (
              <p>Un code attend, valable jusqu'à : {whenLabel(support.activation_expires_at)}</p>
            )}
            <p className="text-[var(--color-ink-soft)]">Téléphones connectés : {support.phones_count}</p>
          </div>
        )}

        {message && (
          <div className="bg-[var(--color-cash-in-soft)] rounded-2xl p-4 flex flex-col gap-3">
            <p className="text-sm font-semibold">Ce code ne sera plus affiché. Copie le message maintenant.</p>
            <p className="text-sm whitespace-pre-wrap select-text break-words bg-white rounded-xl p-3">{message}</p>
            <Button fullWidth icon={copied ? <Check size={18} /> : <Copy size={18} />} onClick={copy}>
              {copied ? 'Message copié' : 'Copier le message'}
            </Button>
          </div>
        )}

        {error && (
          <p role="alert" className="text-sm text-[var(--color-cash-out)]">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="text-sm font-semibold text-[var(--color-cash-in)] flex items-center gap-2">
            <Check size={18} aria-hidden="true" /> {done}
          </p>
        )}

        {asking ? (
          <div className="flex flex-col gap-3 bg-[var(--color-warning-soft)] rounded-2xl p-4">
            <p className="text-sm">{CONFIRM[asking].text}</p>
            <div className="flex gap-3">
              <Button variant="ghost" fullWidth className="bg-white" onClick={() => setAsking(null)} disabled={busy}>
                Annuler
              </Button>
              <Button fullWidth onClick={() => void run(asking)} disabled={busy}>
                {busy ? 'Un instant…' : CONFIRM[asking].label}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Button fullWidth variant={message ? 'secondary' : 'primary'} icon={<KeyRound size={18} />} onClick={() => setAsking('code')}>
              Nouveau code d'activation
            </Button>
            <Button fullWidth variant="secondary" icon={<LogOut size={18} />} onClick={() => setAsking('phones')}>
              Déconnecter tous les téléphones
            </Button>
            <Button fullWidth variant="secondary" icon={<Unlock size={18} />} onClick={() => setAsking('attempts')}>
              Débloquer les essais
            </Button>
          </div>
        )}

        {support && (
          <div>
            <h3 className="font-display font-bold">Historique</h3>
            <p className="text-xs text-[var(--color-ink-soft)]">Le patron voit aussi ces actions.</p>
            <EventList events={support.events} />
          </div>
        )}
      </div>
    </Modal>
  );
}
