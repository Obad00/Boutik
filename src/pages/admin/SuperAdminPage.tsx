import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Plus,
  PowerOff,
  Power,
  Copy,
  Check,
  ArrowLeft,
  Store,
  Pencil,
  LogOut,
  BarChart3,
  List,
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';
import { useShopsStore } from '../../store/shopsStore';
import { CreateShopForm } from '../../components/admin/CreateShopForm';
import { ShopSecurityModal } from '../../components/admin/ShopSecurityModal';
import { PlatformStatsPanel } from '../../components/admin/PlatformStatsPanel';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Badge } from '../../components/ui/Badge';
import { BrandScreen } from '../../components/brand/BrandScreen';
import { Logo } from '../../components/brand/Logo';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { superadminAuthService } from '../../services/client';
import { errorMessage } from '../../services/errors';
import { APP_NAME } from '../../lib/constants';
import type { ActivationCode } from '../../services/interfaces';
import type { Shop } from '../../types';

const UNLOCK_KEY = 'boutik_superadmin_unlocked';
type Tab = 'shops' | 'stats';
type ShopFilter = 'active' | 'inactive';

export function SuperAdminPage() {
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(UNLOCK_KEY) === 'true');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>('stats');
  const [shopFilter, setShopFilter] = useState<ShopFilter>('active');

  const shops = useShopsStore((s) => s.shops);
  const shopsLoading = useShopsStore((s) => s.isLoading);
  const shopsError = useShopsStore((s) => s.error);
  const fetchAll = useShopsStore((s) => s.fetchAll);
  const createShop = useShopsStore((s) => s.createShop);
  const updateShop = useShopsStore((s) => s.updateShop);
  const deactivateShop = useShopsStore((s) => s.deactivateShop);
  const reactivateShop = useShopsStore((s) => s.reactivateShop);

  const [formOpen, setFormOpen] = useState(false);
  const [editingShop, setEditingShop] = useState<Shop | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Shop | null>(null);
  const [reactivateTarget, setReactivateTarget] = useState<Shop | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [security, setSecurity] = useState<{ shop: Shop & { code: string }; initialCode?: ActivationCode } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const visibleShops = shops.filter((s) => (shopFilter === 'active' ? s.is_active : !s.is_active));

  useEffect(() => {
    if (unlocked) fetchAll();
  }, [unlocked, fetchAll]);

  async function handleUnlock() {
    try {
      const session = await superadminAuthService.login(email, password);
      if (session) {
        sessionStorage.setItem(UNLOCK_KEY, 'true');
        setUnlocked(true);
      }
      setError(session ? null : 'Identifiants incorrects');
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  function handleLogout() {
    superadminAuthService.logout();
    sessionStorage.removeItem(UNLOCK_KEY);
    setUnlocked(false);
    setEmail('');
    setPassword('');
    setLogoutConfirmOpen(false);
  }

  function handleCopy(code: string) {
    navigator.clipboard?.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 1500);
  }

  if (!unlocked) {
    return (
      <BrandScreen header={<Logo variant="on-green" className="h-8" />}>
        <div className="flex flex-col items-center text-center gap-4 bg-[var(--color-surface)] rounded-[var(--radius-card-lg)] border border-[var(--color-border)] p-5">
          <div className="w-14 h-14 rounded-2xl bg-[var(--color-accent-soft)] text-[var(--color-primary)] flex items-center justify-center">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p className="font-display font-bold text-lg">Espace Superadmin</p>
            <p className="text-sm text-[var(--color-ink-soft)]">Réservé à l'opérateur de la plateforme {APP_NAME}</p>
          </div>
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            className="text-center"
            autoFocus
          />
          <Input
            type={showPassword ? 'text' : 'password'}
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
            className="text-center"
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="tap-scale w-11 h-11 flex items-center justify-center text-[var(--color-ink-soft)]"
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            }
          />
          {error && <p className="text-sm text-[var(--color-cash-out)]">{error}</p>}
          <Button fullWidth onClick={handleUnlock} disabled={!email || !password}>
            Déverrouiller
          </Button>
          <Link to="/login" className="text-sm font-medium text-[var(--color-primary)] flex items-center gap-1.5 min-h-11">
            <ArrowLeft size={14} /> Retour à la connexion boutique
          </Link>
        </div>
      </BrandScreen>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-canvas)]">
      <header className="flex items-center justify-between bg-[var(--color-surface)] border-b border-[var(--color-border)] pl-4 pr-2 md:px-8 lg:px-12 pt-[max(env(safe-area-inset-top),0.5rem)] pb-2">
        <Logo className="h-7" />
        <button
          onClick={() => setLogoutConfirmOpen(true)}
          className="tap-scale w-11 h-11 rounded-xl text-[var(--color-ink-soft)] hover:bg-black/5 flex items-center justify-center shrink-0"
          aria-label="Déconnexion"
          title="Déconnexion"
        >
          <LogOut size={20} />
        </button>
      </header>

      <div className="flex flex-col gap-5 px-4 md:px-8 lg:px-12 pt-5 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-bold text-xl">Superadmin</h1>
            <p className="text-sm text-[var(--color-ink-soft)]">
              {tab === 'shops' ? 'Créez et gérez les boutiques de la plateforme' : "Vue d'ensemble de toutes les boutiques"}
            </p>
          </div>
          {tab === 'shops' && (
            <Button size="sm" icon={<Plus size={16} />} onClick={() => { setEditingShop(null); setFormOpen(true); }}>
              Nouvelle boutique
            </Button>
          )}
        </div>

        <div className="flex bg-black/[0.04] rounded-full p-1 text-sm font-semibold self-start">
          <button
            onClick={() => setTab('stats')}
            className={`flex items-center gap-1.5 px-4 min-h-11 rounded-full tap-scale ${
              tab === 'stats' ? 'bg-white shadow-sm text-[var(--color-ink)]' : 'text-[var(--color-ink-faint)]'
            }`}
          >
            <BarChart3 size={16} /> Statistiques
          </button>
          <button
            onClick={() => setTab('shops')}
            className={`flex items-center gap-1.5 px-4 min-h-11 rounded-full tap-scale ${
              tab === 'shops' ? 'bg-white shadow-sm text-[var(--color-ink)]' : 'text-[var(--color-ink-faint)]'
            }`}
          >
            <List size={16} /> Boutiques
          </button>
        </div>

        {tab === 'stats' && <PlatformStatsPanel />}

        {tab === 'shops' && shopsError && (
          <div
            role="alert"
            className={
              shops.length === 0
                ? 'flex flex-col items-center pb-10'
                : 'flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--color-warning-soft)] text-[var(--color-ink)] p-4'
            }
          >
            {shops.length === 0 ? (
              <EmptyState
                icon={<AlertCircle size={22} />}
                title="Impossible de charger les boutiques"
                subtitle="Vérifiez votre connexion, puis réessayez."
              />
            ) : (
              <p className="flex items-center gap-2 text-sm">
                <AlertCircle size={18} className="shrink-0 text-[var(--color-warning)]" aria-hidden="true" />
                Impossible de charger les boutiques. La liste affichée n'est peut-être pas à jour.
              </p>
            )}
            <Button variant="secondary" onClick={() => void fetchAll()}>
              Réessayer
            </Button>
          </div>
        )}

        {tab === 'shops' && shopsLoading && shops.length === 0 && (
          <EmptyState icon={<Store size={22} />} title="Chargement des boutiques…" />
        )}

        {tab === 'shops' && (shops.length > 0 || (!shopsError && !shopsLoading)) && (
          <>
            <div className="flex bg-black/[0.04] rounded-full p-1 text-xs font-semibold self-start">
              <button
                onClick={() => setShopFilter('active')}
                className={`px-3 py-1.5 rounded-full tap-scale ${
                  shopFilter === 'active' ? 'bg-white shadow-sm text-[var(--color-ink)]' : 'text-[var(--color-ink-faint)]'
                }`}
              >
                Actives ({shops.filter((s) => s.is_active).length})
              </button>
              <button
                onClick={() => setShopFilter('inactive')}
                className={`px-3 py-1.5 rounded-full tap-scale ${
                  shopFilter === 'inactive' ? 'bg-white shadow-sm text-[var(--color-ink)]' : 'text-[var(--color-ink-faint)]'
                }`}
              >
                Désactivées ({shops.filter((s) => !s.is_active).length})
              </button>
            </div>

            {visibleShops.length === 0 ? (
              <p className="text-sm text-[var(--color-ink-faint)] py-6 text-center">
                {shopFilter === 'active' ? 'Aucune boutique active.' : 'Aucune boutique désactivée.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {visibleShops.map((s) => (
                  <div
                    key={s.id}
                    className={`tap-scale flex flex-col gap-3 bg-[var(--color-surface)] rounded-[var(--radius-card)] p-4 shadow-[0_2px_12px_-4px_rgba(19,26,44,0.08)] ${
                      s.is_active ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center justify-center shrink-0">
                        <Store size={17} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-sm truncate">{s.name}</p>
                          {!s.is_active && <Badge tone="neutral">Désactivée</Badge>}
                          <Badge tone={s.activated_at ? 'success' : 'warning'}>{s.activated_at ? 'Sécurisée' : 'À activer'}</Badge>
                        </div>
                        <p className="text-xs text-[var(--color-ink-faint)] truncate">{s.address} · {s.phone}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 bg-black/[0.04] rounded-full px-3 py-1.5 shrink-0">
                        <span className="font-mono-num font-semibold text-xs">{s.code}</span>
                        <button onClick={() => handleCopy(s.code)} className="tap-scale text-[var(--color-ink-faint)]" aria-label="Copier le code boutique">
                          {copied === s.code ? <Check size={12} className="text-[var(--color-cash-in)]" /> : <Copy size={12} />}
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setSecurity({ shop: s })}
                          className="tap-scale h-11 px-3 rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center gap-1.5 text-xs font-semibold"
                        >
                          <KeyRound size={14} /> Accès
                        </button>
                        <button
                          onClick={() => { setEditingShop(s); setFormOpen(true); }}
                          className="tap-scale w-11 h-11 rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center justify-center"
                          aria-label="Modifier la boutique"
                        >
                          <Pencil size={14} />
                        </button>
                        {s.is_active ? (
                          <button
                            onClick={() => setDeactivateTarget(s)}
                            className="tap-scale h-11 px-3 rounded-xl bg-[var(--color-cash-out-soft)] text-[var(--color-cash-out)] flex items-center gap-1.5 text-xs font-semibold"
                          >
                            <PowerOff size={14} /> Désactiver
                          </button>
                        ) : (
                          <button
                            onClick={() => setReactivateTarget(s)}
                            className="tap-scale h-11 px-3 rounded-xl bg-[var(--color-cash-in-soft)] text-[var(--color-cash-in)] flex items-center gap-1.5 text-xs font-semibold"
                          >
                            <Power size={14} /> Réactiver
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <CreateShopForm
          open={formOpen}
          shop={editingShop}
          onClose={() => setFormOpen(false)}
          onSubmit={async (input) => {
            if (editingShop) {
              await updateShop(editingShop.id, input);
            } else {
              const result = await createShop(input);
              setSecurity({ shop: { ...result.shop, code: result.code }, initialCode: result });
            }
          }}
        />

        {security && (
          <ShopSecurityModal
            key={security.shop.id}
            shop={security.shop}
            initialCode={security.initialCode}
            onClose={() => setSecurity(null)}
            onChanged={fetchAll}
          />
        )}

        <ConfirmDialog
          open={!!deactivateTarget}
          title="Désactiver la boutique"
          message={`La boutique « ${deactivateTarget?.name} » ne sera plus accessible par son code, mais toutes ses données (produits, ventes, clients) restent conservées. Vous pourrez la réactiver à tout moment.`}
          confirmLabel="Désactiver"
          danger
          onConfirm={() => {
            if (deactivateTarget) deactivateShop(deactivateTarget.id);
            setDeactivateTarget(null);
          }}
          onCancel={() => setDeactivateTarget(null)}
        />

        <ConfirmDialog
          open={!!reactivateTarget}
          title="Réactiver la boutique"
          message={`Réactiver « ${reactivateTarget?.name} » ? La boutique redeviendra accessible avec son code actuel.`}
          confirmLabel="Réactiver"
          onConfirm={() => {
            if (reactivateTarget) reactivateShop(reactivateTarget.id);
            setReactivateTarget(null);
          }}
          onCancel={() => setReactivateTarget(null)}
        />

        <ConfirmDialog
          open={logoutConfirmOpen}
          title="Déconnexion"
          message="Voulez-vous vraiment vous déconnecter de l'espace superadmin ?"
          confirmLabel="Se déconnecter"
          danger
          onConfirm={handleLogout}
          onCancel={() => setLogoutConfirmOpen(false)}
        />
      </div>
    </div>
  );
}
