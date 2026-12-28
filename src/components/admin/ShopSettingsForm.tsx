import { useEffect, useState } from 'react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { errorMessage } from '../../services/errors';
import type { ShopSettings } from '../../types';

const withoutPin = (settings: ShopSettings): ShopSettings => ({ ...settings, admin_pin: '', current_admin_pin: '' });

export function ShopSettingsForm({
  settings,
  withPin,
  onSubmit,
}: {
  settings: ShopSettings;
  /** Boutique activée : le PIN se change dans l'onglet Sécurité. */
  withPin: boolean;
  onSubmit: (input: Partial<ShopSettings>) => Promise<void>;
}) {
  const [form, setForm] = useState(() => withoutPin(settings));
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setForm(withoutPin(settings)), [settings]);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="flex flex-col gap-4">
      <Input label="Nom de la boutique" value={form.shop_name} onChange={(e) => setForm({ ...form, shop_name: e.target.value })} />
      <Input label="Adresse" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
      <Input label="Téléphone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      <Input
        label="Message de bas de ticket (optionnel)"
        value={form.receipt_footer ?? ''}
        onChange={(e) => setForm({ ...form, receipt_footer: e.target.value })}
      />
      {withPin && (
        <Input
          label="Nouveau code PIN admin (laisser vide pour le garder)"
          inputMode="numeric"
          autoComplete="off"
          value={form.admin_pin}
          onChange={(e) => setForm({ ...form, admin_pin: e.target.value })}
          maxLength={6}
        />
      )}
      {withPin && form.admin_pin && (
        <Input
          label="Ancien code PIN"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={form.current_admin_pin}
          onChange={(e) => setForm({ ...form, current_admin_pin: e.target.value })}
          maxLength={6}
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-[var(--color-cash-out)]">
          {error}
        </p>
      )}
      <Button onClick={handleSubmit} disabled={submitting}>
        {submitting ? 'Enregistrement…' : saved ? 'Enregistré ✓' : 'Enregistrer'}
      </Button>
    </Card>
  );
}
