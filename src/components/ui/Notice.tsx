import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-2.5 rounded-xl bg-[var(--color-warning-soft)] p-3 text-sm">
      <AlertTriangle size={20} className="shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
