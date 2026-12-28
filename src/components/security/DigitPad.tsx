import { useEffect, useRef } from 'react';
import { Delete } from 'lucide-react';

interface Props {
  label: string;
  length: number;
  value: string;
  onChange: (value: string) => void;
  /** Appelé au dernier chiffre : pas de bouton à chercher. */
  onComplete: (value: string) => void;
  disabled?: boolean;
  /** Le serveur vérifie : le dire, un réseau lent ferait croire l'app figée. */
  busy?: boolean;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'];

/** Grand clavier de chiffres pour le code secret et le PIN. Le clavier d'un ordinateur marche aussi. */
export function DigitPad({ label, length, value, onChange, onComplete, disabled = false, busy = false }: Props) {
  const root = useRef<HTMLDivElement>(null);

  function press(key: string) {
    if (disabled) return;
    if (key === 'delete') return onChange(value.slice(0, -1));
    if (value.length >= length) return;
    const next = value + key;
    onChange(next);
    if (next.length === length) onComplete(next);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || root.current?.closest('[inert]')) return;
      if (e.target instanceof HTMLInputElement) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('delete');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div ref={root} role="group" aria-label={label} className="w-full flex flex-col items-center gap-5">
      <div className="flex gap-3.5" aria-hidden="true">
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            className={`w-4 h-4 rounded-full border-2 ${
              i < value.length ? 'bg-[var(--color-primary)] border-[var(--color-primary)]' : 'border-[var(--color-ink-faint)]'
            }`}
          />
        ))}
      </div>
      <p role="status" className={busy ? 'text-sm text-[var(--color-ink-soft)] -my-2' : 'sr-only'}>
        {busy ? 'Un instant…' : `${value.length} chiffres sur ${length}`}
      </p>
      <div className="w-full max-w-[17rem] grid grid-cols-3 gap-2.5">
        {KEYS.map((key) =>
          key === '' ? (
            <span key="empty" />
          ) : (
            <button
              key={key}
              type="button"
              disabled={disabled}
              onClick={() => press(key)}
              aria-label={key === 'delete' ? 'Effacer' : key}
              className="tap-scale h-16 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-border)] active:bg-[var(--color-accent-soft)] text-[var(--color-ink)] text-2xl font-semibold tabular-nums flex items-center justify-center select-none touch-manipulation disabled:opacity-40"
            >
              {key === 'delete' ? <Delete size={24} /> : key}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
