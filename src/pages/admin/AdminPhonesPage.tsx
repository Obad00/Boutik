import { useEffect, useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { errorMessage } from '../../services/errors';
import { useSecurityStore } from '../../store/securityStore';
import { whenLabel } from '../../lib/security';
import type { ShopPhone } from '../../types';

export function AdminPhonesPage() {
  const { security, error, open, disconnectPhone, disconnectOtherPhones } = useSecurityStore();
  const [target, setTarget] = useState<ShopPhone | 'all' | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => void open(), [open]);

  function close() {
    if (busy) return;
    setTarget(null);
    setFailure(null);
  }

  async function disconnect() {
    setBusy(true);
    setFailure(null);
    try {
      if (target === 'all') await disconnectOtherPhones();
      else if (target) await disconnectPhone(target.id);
      setTarget(null);
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (!security) return error ? <p role="alert" className="text-sm text-[var(--color-cash-out)]">{error}</p> : null;
  const others = security.phones.filter((p) => !p.current);

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h2 className="font-display font-bold mb-1">Téléphones connectés</h2>
        <ul className="flex flex-col divide-y divide-[var(--color-border)]">
          {security.phones.map((phone) => {
            const Icon = phone.type === 'Ordinateur' ? Monitor : Smartphone;
            return (
              <li key={phone.id} className="py-3 flex items-center gap-3">
                <Icon size={22} className="shrink-0 text-[var(--color-ink-soft)]" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{phone.type}</p>
                  <p className="text-xs text-[var(--color-ink-soft)]">{whenLabel(phone.last_used_at)}</p>
                </div>
                {phone.current ? (
                  <Badge tone="success">Ce téléphone</Badge>
                ) : (
                  <Button size="sm" variant="ghost" className="min-h-11 bg-black/[0.04]" onClick={() => setTarget(phone)}>
                    Déconnecter
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        {others.length > 0 && (
          <Button variant="danger" fullWidth className="mt-3" onClick={() => setTarget('all')}>
            Tout déconnecter
          </Button>
        )}
      </Card>

      <p className="text-sm text-[var(--color-ink-soft)]">
        {security.activated
          ? 'Téléphone volé ? Déconnecte-le. Si le voleur connaît ton code secret, change-le aussi.'
          : 'Ta boutique n\'est pas encore activée : un téléphone déconnecté peut revenir avec le code boutique.'}
      </p>

      <Modal open={target !== null} onClose={close} title={target === 'all' ? 'Tout déconnecter' : 'Déconnecter'}>
        <div className="flex flex-col gap-5">
          <p className="text-sm">
            {target === 'all'
              ? 'Tous les autres téléphones devront se reconnecter. Celui-ci reste connecté.'
              : `${target?.type} : ce téléphone devra se reconnecter.`}
          </p>
          {failure && <p role="alert" className="text-sm text-[var(--color-cash-out)]">{failure}</p>}
          <div className="flex gap-3">
            <Button variant="ghost" fullWidth onClick={close} disabled={busy} className="bg-black/[0.04]">
              Annuler
            </Button>
            <Button variant="danger" fullWidth onClick={disconnect} disabled={busy}>
              {busy ? 'Un instant…' : 'Déconnecter'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
