import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Settings, LogOut } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { useShop } from '../../hooks/useShop';
import { useAuthStore } from '../../store/authStore';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { BluetoothStatus } from './BluetoothStatus';
import { LogoMark } from '../brand/Logo';
import { APP_NAME } from '../../lib/constants';

export function AppShell() {
  const { shop } = useShop();
  const logout = useAuthStore((s) => s.logout);
  const activated = useAuthStore((s) => s.session?.activated);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[var(--color-canvas)]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between pl-4 pr-2 pt-[max(env(safe-area-inset-top),0.5rem)] pb-2 bg-[var(--color-surface)] border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <LogoMark className="w-9 h-9" />
            <p className="font-display font-bold truncate">{shop?.name ?? APP_NAME}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <BluetoothStatus compact />
            <NavLink
              to="/admin"
              aria-label="Admin"
              className={({ isActive }) =>
                `w-11 h-11 flex items-center justify-center rounded-xl tap-scale ${
                  isActive ? 'bg-[var(--color-accent-soft)] text-[var(--color-primary)]' : 'text-[var(--color-ink-soft)] hover:bg-black/5'
                }`
              }
            >
              <Settings size={20} />
            </NavLink>
            <button
              onClick={() => setConfirmOpen(true)}
              className="w-11 h-11 flex items-center justify-center rounded-xl text-[var(--color-ink-soft)] hover:bg-black/5 tap-scale"
              aria-label="Déconnexion"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <main className="flex-1 pb-24 lg:pb-8">
          <Outlet />
        </main>

        <BottomNav />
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
    </div>
  );
}
