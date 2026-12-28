import { needsIosInstall } from '../../lib/security';

export function IosInstallHint() {
  if (!needsIosInstall()) return null;
  return (
    <p className="text-sm bg-[var(--color-warning-soft)] text-[var(--color-ink)] rounded-xl p-3">
      <strong>Sur iPhone :</strong> installe d'abord l'app. Touche Partager, puis « Sur l'écran d'accueil ». Ouvre-la ensuite depuis
      l'écran d'accueil.
    </p>
  );
}
