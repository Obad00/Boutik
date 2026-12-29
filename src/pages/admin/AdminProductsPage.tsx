import { useEffect, useState } from 'react';
import { Plus, Pencil, Archive, ClipboardCheck } from 'lucide-react';
import { useShop } from '../../hooks/useShop';
import { useProductsStore } from '../../store/productsStore';
import { ArchivedList } from '../../components/admin/ArchivedList';
import { ProductForm } from '../../components/admin/ProductForm';
import { ArchiveDialog } from '../../components/admin/ArchiveDialog';
import { Button } from '../../components/ui/Button';
import { formatFCFA } from '../../lib/currency';
import { formatQuantity, unitLabel } from '../../lib/quantity';
import { StockCorrectionForm } from '../../components/admin/StockCorrectionForm';
import type { Product } from '../../types';

export function AdminProductsPage() {
  const { shop_id } = useShop();
  const products = useProductsStore((s) => s.products);
  const categories = useProductsStore((s) => s.categories);
  const fetchAll = useProductsStore((s) => s.fetchAll);
  const createProduct = useProductsStore((s) => s.createProduct);
  const updateProduct = useProductsStore((s) => s.updateProduct);
  const correctStock = useProductsStore((s) => s.correctStock);
  const archiveProduct = useProductsStore((s) => s.archiveProduct);
  const restoreProduct = useProductsStore((s) => s.restoreProduct);
  const listArchived = useProductsStore((s) => s.listArchived);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  const [archiving, setArchiving] = useState<Product | null>(null);

  useEffect(() => {
    if (shop_id) fetchAll(shop_id);
  }, [shop_id, fetchAll]);

  const correcting = products.find((p) => p.id === correctingId);

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? '—';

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
          Nouvel article
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {products.map((p) => (
          <div key={p.id} className="flex items-center gap-2 bg-[var(--color-surface)] rounded-2xl p-3.5 shadow-[0_2px_12px_-4px_rgba(19,26,44,0.08)]">
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate">{p.name}</p>
              <p className="text-xs text-[var(--color-ink-faint)]">
                {catName(p.category_id)} · {formatFCFA(p.price_sell)} · {formatQuantity(p.stock_quantity)} {unitLabel(p.unit, p.stock_quantity)}
              </p>
            </div>
            <button
              onClick={() => {
                setEditing(p);
                setFormOpen(true);
              }}
              aria-label={`Modifier ${p.name}`}
              className="tap-scale w-11 h-11 rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center justify-center shrink-0"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={() => setCorrectingId(p.id)}
              aria-label={`Corriger le stock de ${p.name}`}
              className="tap-scale w-11 h-11 rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] flex items-center justify-center shrink-0"
            >
              <ClipboardCheck size={16} />
            </button>
            <button
              onClick={() => setArchiving(p)}
              aria-label={`Archiver ${p.name}`}
              className="tap-scale w-11 h-11 rounded-xl text-[var(--color-ink-soft)] border border-[var(--color-border-strong)] flex items-center justify-center shrink-0"
            >
              <Archive size={16} />
            </button>
          </div>
        ))}
      </div>

      <ArchivedList noun="articles" load={() => listArchived(shop_id!)} onRestore={(id) => restoreProduct(shop_id!, id)} />

      <ProductForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        product={editing}
        categories={categories}
        onCreate={async (input) => {
          if (shop_id) await createProduct(shop_id, input);
        }}
        onUpdate={async (input) => {
          if (shop_id && editing) await updateProduct(shop_id, editing.id, input);
        }}
      />

      {correcting && (
        <StockCorrectionForm
          key={correcting.id}
          product={correcting}
          onClose={() => setCorrectingId(null)}
          onSubmit={(input) => correctStock(shop_id!, correcting.id, input)}
        />
      )}

      <ArchiveDialog
        note={archiving?.stock_quantity ? `Il en reste ${formatQuantity(archiving.stock_quantity)} ${unitLabel(archiving.unit, archiving.stock_quantity)} en stock.` : undefined}
        target={archiving}
        title="Archiver l'article"
        onArchive={async (id) => {
          if (shop_id) await archiveProduct(shop_id, id);
        }}
        onClose={() => setArchiving(null)}
      />
    </div>
  );
}
