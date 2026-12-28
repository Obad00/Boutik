import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, KeyRound, Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { CodeSteps, type CodeStep } from '../../components/security/CodeSteps';
import { EventList } from '../../components/security/EventList';
import { useShop } from '../../hooks/useShop';
import { useSecurityStore } from '../../store/securityStore';
import { useSettingsStore } from '../../store/settingsStore';
import { checkPin, checkSecret } from '../../lib/secretRules';
import { dayLabel } from '../../lib/security';
import { APP_NAME } from '../../lib/constants';

const forgotten = `Oublié ? Demande un nouveau code d'activation à ${APP_NAME}.`;

const SECRET_STEPS: CodeStep[] = [
  { name: 'current', title: 'Ton code secret actuel', hint: forgotten, length: 6 },
  { name: 'next', title: 'Nouveau code secret', hint: '6 chiffres', length: 6, check: checkSecret },
  { name: 'next2', title: 'Répète le nouveau code secret', length: 6, repeat: true },
];

const pinSteps = (secret?: string): CodeStep[] => [
  { name: 'current', title: 'Ton code PIN actuel', hint: forgotten, length: 4 },
  { name: 'next', title: 'Nouveau code PIN', hint: '4 chiffres', length: 4, check: (pin) => checkPin(pin, secret) },
  { name: 'next2', title: 'Répète le nouveau code PIN', length: 4, repeat: true },
];

type View = 'secret' | 'offer-pin' | 'pin' | 'pin-done' | null;

export function AdminSecurityPage() {
  const { shop_id } = useShop();
  const navigate = useNavigate();
  const { security, error, open, fetch, changeSecret } = useSecurityStore();
  const updateSettings = useSettingsStore((s) => s.update);
  const [view, setView] = useState<View>(null);
  /** Gardé le temps de la fenêtre, pour refuser un PIN contenu dans le nouveau secret. */
  const [newSecret, setNewSecret] = useState<string>();

  useEffect(() => void open(), [open]);

  function close() {
    setView(null);
    setNewSecret(undefined);
  }

  if (!security) return error ? <p role="alert" className="text-sm text-[var(--color-cash-out)]">{error}</p> : null;

  return (
    <div className="flex flex-col gap-4">
      {security.activated ? (
        <Card className="flex flex-col gap-3">
          <Button fullWidth icon={<KeyRound size={18} />} onClick={() => setView('secret')}>
            Changer le code secret
          </Button>
          <Button fullWidth variant="secondary" icon={<Lock size={18} />} onClick={() => setView('pin')}>
            Changer le code PIN
          </Button>
          <p className="text-sm text-[var(--color-ink-soft)]">Un employé est parti ? Change les deux.</p>
        </Card>
      ) : (
        <Card className="flex flex-col gap-3">
          <p className="font-display font-bold text-lg">Protège ta boutique</p>
          <p className="text-sm text-[var(--color-ink-soft)]">
            Aujourd'hui, le code boutique suffit pour entrer. Demande ton code d'activation à {APP_NAME}, puis choisis un code secret.
          </p>
          {security.activation_deadline && (
            <p className="text-sm font-semibold">
              À faire avant le {dayLabel(security.activation_deadline)}. Après, il faudra activer la boutique pour se reconnecter.
            </p>
          )}
          <Button fullWidth onClick={() => navigate('/activer')}>
            J'ai mon code d'activation
          </Button>
        </Card>
      )}

      <Card>
        <h2 className="font-display font-bold mb-1">Dernières actions</h2>
        <EventList events={security.events} />
      </Card>

      <Modal open={view !== null} onClose={close} title={view === 'secret' || view === 'offer-pin' ? 'Code secret' : 'Code PIN'}>
        {view === 'secret' && (
          <>
            <p className="text-sm text-center bg-[var(--color-warning-soft)] rounded-xl p-3 mb-4">Les autres téléphones devront se reconnecter.</p>
            <CodeSteps
              key="secret"
              steps={SECRET_STEPS}
              onDone={async ({ current, next }) => {
                await changeSecret(current, next);
                setNewSecret(next);
                setView('offer-pin');
              }}
              stepAfterRefusal={(e) => (e.data.code === 'current_secret_incorrect' ? 'current' : e.status === 422 ? 'next' : 'current')}
            />
          </>
        )}

        {view === 'offer-pin' && (
          <div className="flex flex-col gap-4">
            <p className="flex items-center gap-2 font-semibold text-[var(--color-cash-in)]">
              <Check size={20} aria-hidden="true" /> Code secret changé
            </p>
            <p className="text-sm">Change aussi ton code PIN : un employé qui part connaît peut-être les deux.</p>
            <Button fullWidth onClick={() => setView('pin')}>
              Changer aussi le code PIN
            </Button>
            <Button fullWidth variant="ghost" onClick={close}>
              Garder le même PIN
            </Button>
          </div>
        )}

        {view === 'pin' && (
          <CodeSteps
            key="pin"
            steps={pinSteps(newSecret)}
            onDone={async ({ current, next }) => {
              await updateSettings(shop_id!, { admin_pin: next, current_admin_pin: current });
              setView('pin-done');
              void fetch();
            }}
            stepAfterRefusal={(e) => (e.data.code === 'too_easy' ? 'next' : 'current')}
          />
        )}

        {view === 'pin-done' && (
          <div className="flex flex-col gap-4">
            <p className="flex items-center gap-2 font-semibold text-[var(--color-cash-in)]">
              <Check size={20} aria-hidden="true" /> Code PIN changé
            </p>
            <Button fullWidth onClick={close}>
              Terminer
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
