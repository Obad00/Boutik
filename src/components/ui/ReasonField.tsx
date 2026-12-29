import { Input } from './Input';

interface Props {
  id: string;
  /** Motifs courants : un appui suffit. */
  choices: string[];
  value: string;
  onChange: (reason: string) => void;
  disabled?: boolean;
}

export function ReasonField({ id, choices, value, onChange, disabled }: Props) {
  return (
    <div className="flex flex-col gap-2.5">
      <Input id={id} label="Motif" placeholder="Choisis ou écris" maxLength={200} value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
      {!disabled && (
        <div className="flex flex-wrap gap-2">
          {choices.map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => onChange(choice)}
              aria-pressed={value === choice}
              className={`tap-scale min-h-11 px-3.5 rounded-xl border text-sm font-medium ${
                value === choice
                  ? 'border-[var(--color-primary)] bg-[var(--color-accent-soft)] text-[var(--color-primary)]'
                  : 'border-[var(--color-border-strong)] text-[var(--color-ink-soft)]'
              }`}
            >
              {choice}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
