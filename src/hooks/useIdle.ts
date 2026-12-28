import { useEffect } from 'react';

const ACTIVITY = ['pointerdown', 'keydown', 'input'] as const;

/** Appelle onIdle après `delay` ms sans toucher l'écran, y compris si le téléphone était en veille. */
export function useIdle(active: boolean, delay: number, onIdle: () => void): void {
  useEffect(() => {
    if (!active) return;
    let last = Date.now();
    const check = () => {
      if (Date.now() - last >= delay) onIdle();
    };
    const touch = () => {
      check(); // Premier geste après une longue veille : l'accès a déjà expiré.
      last = Date.now();
    };
    const timer = setInterval(check, 10_000);
    ACTIVITY.forEach((e) => window.addEventListener(e, touch, true));
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      ACTIVITY.forEach((e) => window.removeEventListener(e, touch, true));
      document.removeEventListener('visibilitychange', check);
    };
  }, [active, delay, onIdle]);
}
