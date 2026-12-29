import { useState } from 'react';
import { ArchiveRestore } from 'lucide-react';
import { Button } from '../ui/Button';
import { errorMessage } from '../../services/errors';

interface Props<T> {
  /** « articles », « clients ». */
  noun: string;
  load: () => Promise<T[]>;
  onRestore: (id: string) => Promise<void>;
}

/** Archives d'une liste, chargées seulement si on les demande. */
export function ArchivedList<T extends { id: string; name: string }>({ noun, load, onRestore }: Props<T>) {
  const [items, setItems] = useState<T[] | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setIsBusy(false);
    }
  }

  const refresh = async () => setItems(await load());

  return (
    <section className="flex flex-col gap-2 mt-3">
      <Button variant="ghost" size="sm" className="self-start" onClick={() => (items ? setItems(null) : run(refresh))} disabled={isBusy}>
        {items ? 'Cacher les archives' : `Voir les ${noun} archivés`}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-[var(--color-cash-out)]">
          {error}
        </p>
      )}
      {items?.length === 0 && <p className="text-sm text-[var(--color-ink-soft)] px-3.5">Aucune archive.</p>}
      {items?.map((item) => (
        <div key={item.id} className="flex items-center gap-3 rounded-2xl border border-[var(--color-border)] pl-3.5 pr-2 py-2">
          <p className="flex-1 min-w-0 text-sm font-medium text-[var(--color-ink-soft)] break-words">{item.name}</p>
          <Button
            variant="secondary"
            size="sm"
            icon={<ArchiveRestore size={16} />}
            disabled={isBusy}
            onClick={() =>
              run(async () => {
                await onRestore(item.id);
                await refresh();
              })
            }
          >
            Remettre
          </Button>
        </div>
      ))}
    </section>
  );
}
