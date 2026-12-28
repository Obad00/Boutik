import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, TriangleAlert } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { CodeSteps, type CodeStep } from '../components/security/CodeSteps';
import { IosInstallHint } from '../components/security/IosInstallHint';
import { authService } from '../services/client';
import { ServiceError, errorMessage } from '../services/errors';
import { useAuthStore } from '../store/authStore';
import { checkPin, checkSecret } from '../lib/secretRules';
import { APP_NAME } from '../lib/constants';

const STEPS: CodeStep[] = [
  { name: 'secret', title: 'Choisis ton code secret', hint: '6 chiffres, pour entrer dans la boutique', length: 6, check: checkSecret },
  { name: 'secret2', title: 'Répète ton code secret', length: 6, repeat: true },
  {
    name: 'pin',
    title: 'Choisis ton code PIN',
    hint: "4 chiffres, pour l'espace admin. Garde-le pour toi.",
    length: 4,
    check: (pin, values) => checkPin(pin, values.secret),
  },
  { name: 'pin2', title: 'Répète ton code PIN', length: 4, repeat: true },
];

export function ActivationPage() {
  const activate = useAuthStore((s) => s.activate);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const [step, setStep] = useState<'codes' | 'choose' | 'confirm' | 'done'>('codes');
  const [shopCode, setShopCode] = useState('');
  const [activationCode, setActivationCode] = useState('');
  const [shopName, setShopName] = useState('');
  const [chosen, setChosen] = useState({ secret: '', pin: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Réseau coupé pendant l'activation : elle a peut-être réussi sans que le téléphone le sache. */
  const uncertain = useRef(false);

  async function checkCodes(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setShopName(await authService.checkActivation(shopCode, activationCode));
      setStep('choose');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await activate({ shop_code: shopCode, activation_code: activationCode, ...chosen });
      setStep('done');
    } catch (err) {
      if (!(err instanceof ServiceError)) {
        uncertain.current = true;
        setError(errorMessage(err));
      } else if (uncertain.current && (await login(shopCode, chosen.secret)) === 'ok') {
        setStep('done');
      } else {
        setError(errorMessage(err));
        setStep('codes');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-primary)] px-6 py-6">
      <div className="w-full max-w-sm">
        <h1 className="font-display font-extrabold text-2xl text-white text-center mb-5">
          {step === 'codes' || step === 'done' ? APP_NAME : shopName}
        </h1>

        <div className="bg-white rounded-[var(--radius-card-lg)] p-6 shadow-2xl">
          {step === 'codes' && (
            <form onSubmit={checkCodes} className="flex flex-col gap-4">
              <div>
                <p className="font-display font-bold text-lg">Activer ma boutique</p>
                <p className="text-sm text-[var(--color-ink-soft)]">Les deux codes sont dans le message reçu.</p>
              </div>
              <IosInstallHint />
              <Input
                id="activation-shop"
                label="Code boutique"
                placeholder="Ex: SANDAGA"
                value={shopCode}
                onChange={(e) => setShopCode(e.target.value)}
                autoCapitalize="characters"
                autoComplete="off"
              />
              <Input
                id="activation-code"
                label="Code d'activation"
                placeholder="Ex: K7PM-4RTX"
                value={activationCode}
                onChange={(e) => setActivationCode(e.target.value.toUpperCase())}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                className="tracking-widest"
              />
              {error && (
                <p role="alert" className="text-sm text-[var(--color-cash-out)]">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" fullWidth disabled={busy || !shopCode.trim() || !activationCode.trim()} icon={<ArrowRight size={18} />}>
                {busy ? 'Vérification…' : 'Continuer'}
              </Button>
            </form>
          )}

          {step === 'choose' && (
            <CodeSteps
              steps={STEPS}
              onDone={({ secret, pin }) => {
                setChosen({ secret, pin });
                setError(null);
                setStep('confirm');
              }}
            />
          )}

          {step === 'confirm' && (
            <div className="flex flex-col gap-4">
              <p className="font-display font-bold text-lg">Tout est prêt</p>
              <div className="flex gap-3 bg-[var(--color-warning-soft)] rounded-2xl p-4">
                <TriangleAlert size={22} className="shrink-0" aria-hidden="true" />
                <div className="text-sm">
                  <p className="font-bold">Les autres téléphones devront se reconnecter.</p>
                  <p className="mt-1">Si quelqu'un est en train de vendre, attends la fin de sa vente.</p>
                </div>
              </div>
              <p className="text-sm text-[var(--color-ink-soft)]">Retiens bien ton code secret et ton code PIN. Personne ne peut te les redonner.</p>
              {error && (
                <p role="alert" className="text-sm text-[var(--color-cash-out)]">
                  {error}
                </p>
              )}
              <Button size="lg" fullWidth onClick={confirm} disabled={busy}>
                {busy ? 'Activation…' : 'Activer la boutique'}
              </Button>
              <Button variant="ghost" fullWidth onClick={() => setStep('choose')} disabled={busy}>
                Changer mes codes
              </Button>
            </div>
          )}

          {step === 'done' && (
            <div className="flex flex-col items-center text-center gap-4">
              <CheckCircle2 size={44} className="text-[var(--color-cash-in)]" aria-hidden="true" />
              <div>
                <p className="font-display font-bold text-lg">Ta boutique est activée</p>
                <p className="text-sm text-[var(--color-ink-soft)] mt-1">
                  Ce téléphone reste connecté. Sur un autre téléphone, il faut le code boutique et le code secret.
                </p>
              </div>
              <Button size="lg" fullWidth onClick={() => navigate('/')}>
                Commencer à vendre
              </Button>
            </div>
          )}
        </div>

        {step === 'codes' && (
          <Link to="/login" className="block text-center text-sm font-semibold text-white mt-3 py-3">
            Retour à la connexion
          </Link>
        )}
      </div>
    </div>
  );
}
