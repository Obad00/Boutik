import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
  raised?: boolean;
}

export function Card({ children, padded = true, raised = false, className = '', ...props }: CardProps) {
  return (
    <div
      className={`bg-[var(--color-surface)] rounded-[var(--radius-card)] border ${
        raised ? 'border-[var(--color-border)] shadow-sm' : 'border-[var(--color-border)]'
      } ${padded ? 'p-5' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
