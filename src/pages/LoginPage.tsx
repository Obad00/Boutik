import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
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
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-primary)] px-6 py-6">
      <div className="w-full max-w-sm">
        <div className={`flex flex-col items-center text-center ${step === 'secret' ? 'mb-5' : 'mb-8'}`}>
          {step !== 'secret' && (
            <div className="w-16 h-16 rounded-3xl bg-white/10 flex items-center justify-center mb-5">
              <img src="/icons/boutik-icon-monochrome.svg" alt="" className="w-8 h-8" />
            </div>
          )}
          <h1 className="font-display font-extrabold text-3xl text-white">{APP_NAME}</h1>
          <p className="text-white/60 mt-2 text-sm">{APP_TAGLINE}</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step !== 'secret') void connect();
          }}
          className="bg-white rounded-[var(--radius-card-lg)] p-6 shadow-2xl flex flex-col gap-4"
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
          <Link to="/activer" className="block text-center text-sm font-semibold text-white mt-3 py-3">
            J'ai un code d'activation
          </Link>
        )}
        <Link to="/superadmin" className="block text-center text-xs text-white/40 mt-3">
          Espace superadmin
        </Link>
      </div>
    </div>
  );
}
