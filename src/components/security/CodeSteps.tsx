import { useState } from 'react';
import { DigitPad } from './DigitPad';
import { Button } from '../ui/Button';
import { ServiceError, errorMessage } from '../../services/errors';

export interface CodeStep {
  name: string;
  title: string;
  hint?: string;
  length: 4 | 6;
  /** Deuxième saisie du code demandé juste avant. */
  repeat?: boolean;
  check?: (value: string, values: Record<string, string>) => string | null;
}

interface Props {
  steps: CodeStep[];
  onDone: (values: Record<string, string>) => Promise<void> | void;
  /** Étape à reprendre après un refus du serveur (la première par défaut). */
  stepAfterRefusal?: (error: ServiceError) => string;
}

/** Une question par écran, avec le grand clavier. */
export function CodeSteps({ steps, onDone, stepAfterRefusal }: Props) {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(false);
  const step = steps[index];

  function goTo(next: number, message: string | null = null) {
    setIndex(next);
    setValue('');
    setError(message);
    setRetry(false);
  }

  async function finish(all: Record<string, string>) {
    setBusy(true);
    setError(null);
    try {
      await onDone(all);
    } catch (e) {
      if (e instanceof ServiceError) {
        goTo(Math.max(0, steps.findIndex((s) => s.name === stepAfterRefusal?.(e))), errorMessage(e));
      } else {
        // Réseau : les codes déjà saisis sont gardés.
        setError(errorMessage(e));
        setRetry(true);
      }
    } finally {
      setBusy(false);
    }
  }

  function handleComplete(entered: string) {
    if (step.repeat && entered !== values[steps[index - 1].name]) {
      return goTo(index - 1, 'Les deux codes sont différents. Recommence.');
    }
    const problem = step.check?.(entered, values);
    if (problem) return goTo(index, problem);

    const all = { ...values, [step.name]: entered };
    setValues(all);
    if (index < steps.length - 1) goTo(index + 1);
    else void finish(all);
  }

  return (
    <div className="w-full flex flex-col items-center text-center gap-4">
      <div>
        <p className="font-display font-bold text-lg">{step.title}</p>
        {step.hint && <p className="text-sm text-[var(--color-ink-soft)] mt-1">{step.hint}</p>}
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-[var(--color-cash-out)]">
          {error}
        </p>
      )}
      <DigitPad
        label={step.title}
        length={step.length}
        value={value}
        onChange={(v) => {
          setValue(v);
          if (v) setError(null);
        }}
        onComplete={handleComplete}
        disabled={busy || retry}
        busy={busy}
      />
      {retry && (
        <Button fullWidth onClick={() => void finish(values)} disabled={busy}>
          Réessayer
        </Button>
      )}
      {index > 0 && !busy && (
        <Button type="button" variant="ghost" fullWidth onClick={() => goTo(index - 1)}>
          Retour
        </Button>
      )}
    </div>
  );
}
