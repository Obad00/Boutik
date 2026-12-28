import { useId, type ReactNode } from 'react';

/** Bord d'auvent, repris du T du logo. */
function AwningEdge() {
  const id = useId();
  return (
    <svg width="100%" height="20" aria-hidden="true" className="block shrink-0">
      <pattern id={id} width="48" height="20" patternUnits="userSpaceOnUse">
        <path fill="var(--color-primary)" d="M0 0H24V8A12 12 0 0 1 0 8Z" />
        <path fill="var(--color-brand-yellow)" d="M24 0H48V8A12 12 0 0 1 24 8Z" />
      </pattern>
      <rect width="100%" height="20" fill={`url(#${id})`} />
    </svg>
  );
}

/** Écrans d'entrée (connexion, activation, superadmin) : bandeau vert, puis le contenu sur fond clair. */
export function BrandScreen({ header, children }: { header: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--color-canvas)]">
      <header className="bg-[var(--color-primary)] text-white px-6 pt-[max(env(safe-area-inset-top),1.5rem)] pb-5 flex flex-col items-center text-center">
        {header}
      </header>
      <AwningEdge />
      <main className="flex-1 w-full max-w-sm mx-auto px-4 pt-5 pb-6 sm:pt-10">{children}</main>
    </div>
  );
}
