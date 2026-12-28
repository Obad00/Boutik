import type { InputHTMLAttributes, ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  /** Icône/bouton affiché à l'intérieur du champ, aligné à droite (ex: bascule afficher/masquer). */
  rightElement?: ReactNode;
}

export function Input({ label, className = '', id, rightElement, ...props }: InputProps) {
  return (
    <div className="w-full flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-[var(--color-ink)]">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={id}
          className={`w-full px-4 py-3 rounded-xl min-h-12 bg-[var(--color-surface)] border border-[var(--color-border-strong)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:outline-none text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)] transition-colors ${rightElement ? 'pr-12' : ''} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center">{rightElement}</div>
        )}
      </div>
    </div>
  );
}
