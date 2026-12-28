import { useEffect } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Package, Tags, Users, Settings as SettingsIcon, ShieldCheck, Smartphone } from 'lucide-react';
import { useShop } from '../../hooks/useShop';
import { useSettingsStore } from '../../store/settingsStore';
import { useAdminAccessStore } from '../../store/adminAccessStore';
import { useIdle } from '../../hooks/useIdle';
import { ADMIN_IDLE_MS } from '../../lib/constants';
import { AdminPinForm } from '../../components/admin/AdminPinForm';

const sections = [
  { path: '/admin/produits', label: 'Produits', icon: Package },
  { path: '/admin/categories', label: 'Catégories', icon: Tags },
  { path: '/admin/clients', label: 'Clients', icon: Users },
  { path: '/admin/parametres', label: 'Paramètres', icon: SettingsIcon },
  { path: '/admin/securite', label: 'Sécurité', icon: ShieldCheck },
  { path: '/admin/telephones', label: 'Téléphones', icon: Smartphone },
];

export function AdminDashboard() {
  const { shop_id } = useShop();
  const fetchSettings = useSettingsStore((s) => s.fetch);
  const location = useLocation();

  const navigate = useNavigate();
  const status = useAdminAccessStore((s) => s.status);
  const expire = useAdminAccessStore((s) => s.expire);
  const leave = useAdminAccessStore((s) => s.leave);

  useIdle(status === 'open', ADMIN_IDLE_MS, expire);

  // Sortir de l'espace admin, ou se déconnecter, ferme l'accès.
  useEffect(() => leave, [leave]);

  useEffect(() => {
    if (shop_id) fetchSettings(shop_id);
  }, [shop_id, fetchSettings]);

  if (status === 'closed') {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6">
        <AdminPinForm message="Entrez le code PIN pour continuer" />
      </div>
    );
  }

  const isRoot = location.pathname === '/admin' || location.pathname === '/admin/';

  const expired = status === 'expired';

  return (
    <>
      {/* L'écran reste monté sous la demande de PIN : la saisie en cours n'est pas perdue. */}
      <div inert={expired}>
        <div className="px-4 md:px-6 pt-4 md:pt-6 pb-4 max-w-4xl mx-auto flex flex-col gap-4">
          <h1 className="font-display font-bold text-xl">Administration</h1>

          <div className="flex flex-wrap gap-2">
            {sections.map((s) => (
              <NavLink
                key={s.path}
                to={s.path}
                className={({ isActive }) =>
                  `tap-scale shrink-0 flex items-center gap-1.5 px-3.5 min-h-11 rounded-xl border text-sm font-semibold ${
                    isActive ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white' : 'bg-[var(--color-surface)] text-[var(--color-ink-soft)]'
                  }`
                }
              >
                <s.icon size={16} />
                {s.label}
              </NavLink>
            ))}
          </div>

          {isRoot ? (
            <p className="text-sm text-[var(--color-ink-soft)]">Choisissez une section à gérer ci-dessus.</p>
          ) : (
            <Outlet />
          )}
        </div>
      </div>
      {expired && (
        <div role="dialog" aria-modal="true" aria-label="Code PIN demandé" className="fixed inset-0 z-[60] flex items-center justify-center px-6 bg-[var(--color-canvas)]">
          <AdminPinForm message="Par sécurité, entre de nouveau le code PIN. Ta saisie est gardée." onLeave={() => navigate('/')} />
        </div>
      )}
    </>
  );
}
