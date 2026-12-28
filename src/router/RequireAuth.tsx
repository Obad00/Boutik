import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useShop } from '../hooks/useShop';
import { useAuthStore } from '../store/authStore';
import { LogoMark } from '../components/brand/Logo';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useShop();
  const isInitializing = useAuthStore((s) => s.isInitializing);

  // Tant que la session n'a pas fini d'être relue sur le téléphone,
  // ne pas rediriger — sinon on redirige vers /login sur la seule base de
  // l'état initial (non authentifié) avant que init() ait eu la chance de
  // s'exécuter. Rediriger seulement une fois la vérification terminée ET
  // confirmée négative.
  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-canvas)]">
        <LogoMark className="w-14 h-14 animate-pulse" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
