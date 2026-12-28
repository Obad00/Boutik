import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { BrandScreen } from '../components/brand/BrandScreen';
import { Logo } from '../components/brand/Logo';
import { DigitPad } from '../components/security/DigitPad';
import { IosInstallHint } from '../components/security/IosInstallHint';
import { useAuthStore } from '../store/authStore';
import { useCartStore } from '../store/cartStore';
import { APP_NAME, APP_TAGLINE } from '../lib/constants';

export function LoginPage() {
  const [code, setCode] = useState('');
  const [secret, setSecret] = useState('');
  const [step, setStep] = useState<'code' | 'secret' | 'activation'>('code');
  const login = useAuthStore((s) => s.login);
  const isLoading = useAuthStore((s) => s.isLoading);
  const error = useAuthStore((s) => s.error);
  const notice = useAuthStore((s) => s.notice);
  const clearError = useAuthStore((s) => s.clearError);
  const cartKept = useCartStore((s) => s.lines.length > 0);
  const navigate = useNavigate();

  useEffect(() => clearError, [clearError]);

  async function connect(enteredSecret?: string) {
    const result = await login(code, enteredSecret);
    setSecret('');
    if (result === 'ok') navigate('/');
    else if (result !== 'failed') setStep(result);
  }

  function changeShop() {
    setStep('code');
    setSecret('');
    clearError();
  }

  return (
    <BrandScreen
      header={
        <>
          <h1>
            <Logo variant="on-green" className={step === 'secret' ? 'h-8' : 'h-12 mt-4'} />
          </h1>
          <p className={`text-white/90 text-sm ${step === 'secret' ? 'mt-2' : 'mt-4 mb-2'}`}>{APP_TAGLINE}</p>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step !== 'secret') void connect();
        }}
        className="bg-[var(--color-surface)] rounded-[var(--radius-card-lg)] border border-[var(--color-border)] p-5 flex flex-col gap-4"
      >
        {notice && (
          <p role="status" className="text-sm bg-[var(--color-warning-soft)] text-[var(--color-ink)] rounded-xl p-3">
            {notice} {cartKept && 'Ton panier est gardé.'}
          </p>
        )}

        {step === 'secret' ? (
          <>
            <div className="text-center">
              <p className="font-display font-bold text-lg">Code secret</p>
              <p className="text-sm text-[var(--color-ink-soft)]">Boutique {code.trim().toUpperCase()}</p>
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-center text-[var(--color-cash-out)]">
                {error}
              </p>
            )}
            <DigitPad
              label="Code secret"
              length={6}
              value={secret}
              onChange={(v) => {
                setSecret(v);
                if (v && error) clearError();
              }}
              onComplete={connect}
              disabled={isLoading}
              busy={isLoading}
            />
            <p className="text-xs text-center text-[var(--color-ink-soft)]">
              Code secret oublié ? Demande un nouveau code d'activation à {APP_NAME}.
            </p>
            <Button type="button" variant="ghost" onClick={changeShop} disabled={isLoading}>
              Changer de boutique
            </Button>
          </>
        ) : (
          <>
            {/* Pas maintenant si un panier est gardé : l'app installée ne le retrouverait pas. */}
            {!cartKept && <IosInstallHint />}
            <Input
              id="shop-code"
              label="Code boutique"
              placeholder="Ex: SANDAGA"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setStep('code');
              }}
              autoCapitalize="characters"
              autoFocus
            />
            {error && (
              <p role="alert" className="text-sm text-[var(--color-cash-out)] -mt-2">
                {error}
              </p>
            )}
            {step === 'activation' ? (
              <Button type="button" size="lg" fullWidth onClick={() => navigate('/activer')}>
                Activer ma boutique
              </Button>
            ) : (
              <Button type="submit" size="lg" fullWidth disabled={isLoading || !code.trim()} icon={<ArrowRight size={18} />}>
                {isLoading ? 'Connexion…' : 'Se connecter'}
              </Button>
            )}
          </>
        )}
      </form>

      {step !== 'secret' && (
        <Link to="/activer" className="block text-center text-sm font-semibold text-[var(--color-primary)] mt-2 py-3">
          J'ai un code d'activation
        </Link>
      )}
      <Link to="/superadmin" className="block text-center text-xs text-[var(--color-ink-soft)] py-3.5">
        Espace superadmin
      </Link>
    </BrandScreen>
  );
}
