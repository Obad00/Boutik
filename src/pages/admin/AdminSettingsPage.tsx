import { useEffect } from 'react';
import { useShop } from '../../hooks/useShop';
import { useAuthStore } from '../../store/authStore';
import { useSettingsStore } from '../../store/settingsStore';
import { ShopSettingsForm } from '../../components/admin/ShopSettingsForm';

export function AdminSettingsPage() {
  const { shop_id } = useShop();
  const settings = useSettingsStore((s) => s.settings);
  const fetchSettings = useSettingsStore((s) => s.fetch);
  const activated = useAuthStore((s) => s.session?.activated ?? false);
  const update = useSettingsStore((s) => s.update);

  useEffect(() => {
    if (shop_id) fetchSettings(shop_id);
  }, [shop_id, fetchSettings]);

  if (!settings) return null;

  return <ShopSettingsForm settings={settings} withPin={!activated} onSubmit={(input) => update(shop_id!, input)} />;
}
