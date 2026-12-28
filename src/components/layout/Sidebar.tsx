import { NavLink } from 'react-router-dom';
import { useState } from 'react';
import { ShoppingCart, Package, Wallet, HandCoins, History, Settings, LogOut } from 'lucide-react';
import { useShop } from '../../hooks/useShop';
import { useAuthStore } from '../../store/authStore';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { BluetoothStatus } from './BluetoothStatus';
import { Logo } from '../brand/Logo';
import { APP_NAME } from '../../lib/constants';

const ICONS = { ShoppingCart, Package, Wallet, HandCoins, History };

const items = [
  { key: 'sale', label: 'Vente', path: '/', icon: 'ShoppingCart' as const },
  { key: 'stock', label: 'Stock', path: '/stock', icon: 'Package' as const },
  { key: 'cash', label: 'Caisse', path: '/caisse', icon: 'Wallet' as const },
  { key: 'credit', label: 'Crédits', path: '/credits', icon: 'HandCoins' as const },
  { key: 'history', label: 'Historique', path: '/historique', icon: 'History' as const },
];

export function Sidebar() {
  const { shop } = useShop();
  const logout = useAuthStore((s) => s.logout);
  const activated = useAuthStore((s) => s.session?.activated);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[var(--color-surface)] border-r border-[var(--color-border)] h-screen sticky top-0 z-40 px-4 py-6">
      <Logo className="h-7 mx-2 self-start" />

      <div className="px-2 mt-6 mb-3 min-w-0">
        <p className="font-display font-semibold leading-tight truncate">{shop?.name ?? APP_NAME}</p>
        <p className="text-xs text-[var(--color-ink-soft)] mt-0.5 truncate">{shop?.address}</p>
      </div>

      <div className="-ml-1 mb-4">
        <BluetoothStatus />
      </div>

      <nav className="flex-1 flex flex-col gap-1">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          return (
            <NavLink
              key={item.key}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 min-h-11 rounded-xl text-sm tap-scale ${
                  isActive
                    ? 'bg-[var(--color-accent-soft)] text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--color-ink-soft)] font-medium hover:bg-black/[0.04]'
                }`
              }
            >
              <Icon size={19} strokeWidth={2.2} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="flex flex-col gap-1 pt-4 border-t border-[var(--color-border)]">
        <NavLink
          to="/admin"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 min-h-11 rounded-xl text-sm tap-scale ${
              isActive
                ? 'bg-[var(--color-accent-soft)] text-[var(--color-primary)] font-semibold'
                : 'text-[var(--color-ink-soft)] font-medium hover:bg-black/[0.04]'
            }`
          }
        >
          <Settings size={19} strokeWidth={2.2} />
          Admin
        </NavLink>
        <button
          onClick={() => setConfirmOpen(true)}
          className="flex items-center gap-3 px-3 min-h-11 rounded-xl font-medium text-sm text-[var(--color-ink-soft)] hover:bg-black/[0.04] tap-scale"
        >
          <LogOut size={19} strokeWidth={2.2} />
          Déconnexion
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Déconnexion"
        message={
          activated
            ? 'Pour revenir, il faudra le code boutique et le code secret.'
            : 'Voulez-vous vraiment vous déconnecter ? Vous devrez ressaisir le code boutique pour vous reconnecter.'
        }
        confirmLabel="Se déconnecter"
        danger
        onConfirm={logout}
        onCancel={() => setConfirmOpen(false)}
      />
    </aside>
  );
}
