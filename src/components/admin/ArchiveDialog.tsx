import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { errorMessage } from '../../services/errors';

interface Props {
  /** Élément à archiver ; null = fenêtre fermée. */
  target: { id: string; name: string } | null;
  title: string;
  onArchive: (id: string) => Promise<void>;
  onClose: () => void;
  /** Précision propre à cet élément, ex. le stock restant. */
  note?: string;
}

/** Demande confirmation, puis affiche le refus du serveur s'il y en a un. */
export function ArchiveDialog({ target, title, onArchive, onClose, note }: Props) {
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!target) return null;

  function handleClose() {
    if (archiving) return;
    setError(null);
    onClose();
  }

  async function handleArchive() {
    setArchiving(true);
    try {
      await onArchive(target!.id);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setArchiving(false);
    }
  }

  return (
    <Modal open onClose={handleClose} title={error ? 'Archivage impossible' : title}>
      <div className="flex flex-col gap-5">
        {error ? (
          <p role="alert" className="text-sm text-[var(--color-ink)]">{error}</p>
        ) : (
          <p className="text-sm text-[var(--color-ink-soft)]">
            « <strong className="text-[var(--color-ink)] break-words">{target.name}</strong> » quitte les listes. {note} Rien n'est effacé, et tu peux le remettre quand tu veux.
          </p>
        )}
        {error ? (
          <Button fullWidth onClick={handleClose}>
            Compris
          </Button>
        ) : (
          <div className="flex gap-3">
            <Button variant="ghost" fullWidth onClick={handleClose} disabled={archiving} className="border border-[var(--color-border-strong)]">
              Annuler
            </Button>
            <Button fullWidth onClick={handleArchive} disabled={archiving}>
              {archiving ? 'Archivage…' : 'Archiver'}
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
