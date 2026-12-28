import { APP_NAME } from '../../lib/constants';

type Variant = 'color' | 'on-green' | 'mono';

const COLORS: Record<Variant, { letters: string; stripes: string }> = {
  color: { letters: 'var(--color-primary)', stripes: 'var(--color-brand-yellow)' },
  'on-green': { letters: '#FFFFFF', stripes: 'var(--color-brand-yellow)' },
  mono: { letters: 'currentColor', stripes: 'currentColor' },
};

/** Le T : un pied et cinq bandes d'auvent. La bande du milieu prolonge le pied. */
function AwningT({ letters, stripes }: { letters: string; stripes: string }) {
  return (
    <>
      {/* Bandes jaunes dessous et un peu plus larges : aucun filet entre deux couleurs. */}
      <path fill={stripes} d="M17.5 0H36.5V24.5A9.5 8.5 0 0 1 17.5 24.5ZM59.5 0H78.5V24.5A9.5 8.5 0 0 1 59.5 24.5Z" />
      <path fill={letters} d="M0 0H18V24A9 9 0 0 1 0 24ZM36 0H60V100H36ZM78 0H96V24A9 9 0 0 1 78 24Z" />
    </>
  );
}

/** Le mot ETAL. La hauteur se règle avec className (ex : h-10). */
export function Logo({ variant = 'color', className = 'h-10' }: { variant?: Variant; className?: string }) {
  const { letters, stripes } = COLORS[variant];
  return (
    <svg viewBox="0 0 348 100" role="img" aria-label={APP_NAME} className={`w-auto ${className}`}>
      <g fill={letters}>
        <path d="M0 0H70V22H24V39H64V61H24V78H70V100H0Z" />
        <path fillRule="evenodd" d="M205 0H237L270 100H245L238.5 79H203.5L197 100H172ZM210 58H232L221 23Z" />
        <path d="M280 0H304V78H348V100H280Z" />
      </g>
      <g transform="translate(80 0)">
        <AwningT letters={letters} stripes={stripes} />
      </g>
    </svg>
  );
}

/** Le T seul sur un carré vert, comme l'icône de l'app. Décoratif : le nom est écrit à côté. */
export function LogoMark({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center justify-center rounded-xl bg-[var(--color-primary)] shrink-0 ${className}`}>
      <svg viewBox="0 0 96 100" aria-hidden="true" className="w-[62%] h-[62%]">
        <AwningT letters="#FFFFFF" stripes="var(--color-brand-yellow)" />
      </svg>
    </span>
  );
}
