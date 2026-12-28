import { useEffect } from 'react';
import { AppRouter } from './router';
import { useAuthStore } from './store/authStore';

function App() {
  const init = useAuthStore((s) => s.init);
  const disconnected = useAuthStore((s) => s.disconnected);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    // Un 401 sur un appel boutique (token expiré/révoqué) doit faire
    // retomber l'app en état déconnecté plutôt que de rester bloquée sur
    // des requêtes qui échouent en boucle — voir http.ts.
    const onUnauthorized = () => disconnected();
    window.addEventListener('boutik:shop-unauthorized', onUnauthorized);
    return () => window.removeEventListener('boutik:shop-unauthorized', onUnauthorized);
  }, [disconnected]);

  useEffect(() => {
    // Connexion ou déconnexion dans un autre onglet : ils partagent la même session.
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'boutik_session') window.location.reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return <AppRouter />;
}

export default App;
