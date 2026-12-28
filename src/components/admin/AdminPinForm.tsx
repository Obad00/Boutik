import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useAdminAccessStore } from '../../store/adminAccessStore';
import { errorMessage } from '../../services/errors';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

/** `onLeave` : présent quand l'accès a expiré, pour quitter sans donner le PIN. */
export function AdminPinForm({ message, onLeave }: { message: string; onLeave?: () => void }) {
  const open = useAdminAccessStore((s) => s.open);
  const [pin, setPin] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pin || checking) return;
    setChecking(true);
    try {
      await open(pin);
    } catch (err) {
      setError(errorMessage(err));
      setChecking(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xs flex flex-col items-center text-center gap-4">
      <div className="w-14 h-14 rounded-3xl bg-[var(--color-primary)] text-white flex items-center justify-center">
        <Lock size={22} />
      </div>
      <div>
        <p className="font-display font-bold text-lg">Accès Admin</p>
        <p className="text-sm text-[var(--color-ink-soft)]">{message}</p>
      </div>
      <Input
        type="password"
        inputMode="numeric"
        placeholder="Code PIN"
        aria-label="Code PIN"
        autoComplete="off"
        value={pin}
        onChange={(e) => {
          setPin(e.target.value);
          setError(null);
        }}
        className="text-center tracking-widest"
        autoFocus
      />
      {error && (
        <p role="alert" className="text-sm text-[var(--color-cash-out)]">
          {error}
        </p>
      )}
      <Button type="submit" fullWidth disabled={!pin || checking}>
        {checking ? 'Vérification…' : 'Déverrouiller'}
      </Button>
      {onLeave && (
        <Button type="button" variant="ghost" fullWidth onClick={onLeave}>
          Quitter l'espace admin
        </Button>
      )}
    </form>
  );
}
