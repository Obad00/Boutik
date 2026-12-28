import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-[var(--color-primary-dark)]/50" onClick={onClose} />
      <div className="relative w-full sm:max-w-md bg-[var(--color-surface)] rounded-t-2xl sm:rounded-2xl max-h-[88dvh] flex flex-col shadow-lg pb-[env(safe-area-inset-bottom)] sm:pb-0 animate-[slideUp_0.2s_ease-out]">
        <div className="flex items-center justify-between pl-5 pr-3 py-3 border-b border-[var(--color-border)]">
          <h2 className="font-display font-bold text-lg text-[var(--color-ink)]">{title}</h2>
          <button
            onClick={onClose}
            className="tap-scale w-11 h-11 flex items-center justify-center rounded-xl hover:bg-black/5 text-[var(--color-ink-soft)]"
            aria-label="Fermer"
          >
            <X size={20} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 flex-1">{children}</div>
        {footer && <div className="px-5 py-4 border-t border-[var(--color-border)]">{footer}</div>}
      </div>
    </div>
  );
}
