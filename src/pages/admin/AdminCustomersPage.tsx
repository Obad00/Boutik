import { useEffect, useState } from 'react';
import { Plus, Pencil, Archive } from 'lucide-react';
import { useShop } from '../../hooks/useShop';
import { useCustomersStore } from '../../store/customersStore';
import { ArchivedList } from '../../components/admin/ArchivedList';
import { CustomerForm } from '../../components/admin/CustomerForm';
import { ArchiveDialog } from '../../components/admin/ArchiveDialog';
import { Button } from '../../components/ui/Button';
import { formatFCFA } from '../../lib/currency';
import type { Customer } from '../../types';

export function AdminCustomersPage() {
  const { shop_id } = useShop();
  const customers = useCustomersStore((s) => s.customers);
  const fetchAll = useCustomersStore((s) => s.fetchAll);
  const createCustomer = useCustomersStore((s) => s.createCustomer);
  const updateCustomer = useCustomersStore((s) => s.updateCustomer);
  const archiveCustomer = useCustomersStore((s) => s.archiveCustomer);
  const restoreCustomer = useCustomersStore((s) => s.restoreCustomer);
  const listArchived = useCustomersStore((s) => s.listArchived);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [archiving, setArchiving] = useState<Customer | null>(null);

  useEffect(() => {
    if (shop_id) fetchAll(shop_id);
  }, [shop_id, fetchAll]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button
          size="sm"
          icon={<Plus size={16} />}
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          Nouveau client
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {customers.map((c) => (
          <div key={c.id} className="flex items-center gap-3 bg-[var(--color-surface)] rounded-2xl p-3.5 shadow-[0_2px_12px_-4px_rgba(19,26,44,0.08)]">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{c.name}</p>
              <p className="text-xs text-[var(--color-ink-faint)]">
                {c.phone ?? 'Pas de téléphone'} · Dette : {formatFCFA(c.current_debt)}
              </p>
            </div>
            <button
              onClick={() => {
                setEditing(c);
                setFormOpen(true);
              }}
              aria-label={`Modifier ${c.name}`}
              className="tap-scale w-11 h-11 rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center justify-center shrink-0"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={() => setArchiving(c)}
              aria-label={`Archiver ${c.name}`}
              className="tap-scale w-11 h-11 rounded-xl text-[var(--color-ink-soft)] border border-[var(--color-border-strong)] flex items-center justify-center shrink-0"
            >
              <Archive size={16} />
            </button>
          </div>
        ))}
      </div>

      <ArchivedList noun="clients" load={() => listArchived(shop_id!)} onRestore={(id) => restoreCustomer(shop_id!, id)} />

      <CustomerForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        customer={editing}
        onSubmit={async (input) => {
          if (!shop_id) return;
          if (editing) await updateCustomer(shop_id, editing.id, input);
          else await createCustomer(shop_id, input);
        }}
      />

      <ArchiveDialog
        target={archiving}
        title="Archiver le client"
        onArchive={async (id) => {
          if (shop_id) await archiveCustomer(shop_id, id);
        }}
        onClose={() => setArchiving(null)}
      />
    </div>
  );
}
