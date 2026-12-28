import { Search, X } from 'lucide-react';

export function ProductSearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]" aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Rechercher un article…"
        aria-label="Rechercher un article"
        enterKeyHint="search"
        className="w-full h-12 pl-11 pr-12 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border-strong)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:outline-none text-base placeholder:text-[var(--color-ink-faint)]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Effacer la recherche"
          className="tap-scale absolute right-0.5 top-0.5 w-11 h-11 flex items-center justify-center text-[var(--color-ink-soft)]"
        >
          <X size={18} />
        </button>
      )}
    </div>
  );
}
