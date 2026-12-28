import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useAdminAccessStore } from '../../store/adminAccessStore';
import { errorMessage } from '../../services/errors';
import { useAuthStore } from '../../store/authStore';
import { DigitPad } from '../security/DigitPad';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

/** `onLeave` : présent quand l'accès a expiré, pour quitter sans donner le PIN. */
export function AdminPinForm({ message, onLeave }: { message: string; onLeave?: () => void }) {
  const open = useAdminAccessStore((s) => s.open);
  // Avant l'activation, un ancien PIN peut avoir une autre longueur ou des lettres.
  const activated = useAuthStore((s) => s.session?.activated ?? false);
  const [pin, setPin] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(entered: string) {
    if (!entered || checking) return;
    setChecking(true);
    try {
      await open(entered);
    } catch (err) {
      setError(errorMessage(err));
      if (activated) setPin('');
      setChecking(false);
    }
  }

  function handleChange(value: string) {
    setPin(value);
    if (value) setError(null);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit(pin);
      }}
      className="w-full max-w-xs flex flex-col items-center text-center gap-4">
      <div className="w-14 h-14 rounded-2xl bg-[var(--color-accent-soft)] text-[var(--color-primary)] flex items-center justify-center">
        <Lock size={22} />
      </div>
      <div>
        <p className="font-display font-bold text-lg">Accès Admin</p>
        <p className="text-sm text-[var(--color-ink-soft)]">{message}</p>
      </div>
      {!activated && (
        <Input
          type="password"
          inputMode="numeric"
          placeholder="Code PIN"
          aria-label="Code PIN"
          autoComplete="off"
          value={pin}
          onChange={(e) => handleChange(e.target.value)}
          className="text-center tracking-widest"
          autoFocus
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-[var(--color-cash-out)]">
          {error}
        </p>
      )}
      {activated ? (
        <DigitPad label="Code PIN" length={4} value={pin} onChange={handleChange} onComplete={submit} disabled={checking} busy={checking} />
      ) : (
        <Button type="submit" fullWidth disabled={!pin || checking}>
          {checking ? 'Vérification…' : 'Déverrouiller'}
        </Button>
      )}
      {onLeave && (
        <Button type="button" variant="ghost" fullWidth onClick={onLeave}>
          Quitter l'espace admin
        </Button>
      )}
    </form>
  );
}
