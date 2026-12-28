import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { errorMessage } from '../../services/errors';

interface Props {
  /** Élément à supprimer ; null = fenêtre fermée. */
  target: { id: string; name: string } | null;
  title: string;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

/** Demande confirmation, puis affiche le refus du serveur s'il y en a un. */
export function DeleteDialog({ target, title, onDelete, onClose }: Props) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!target) return null;

  function handleClose() {
    if (deleting) return;
    setError(null);
    onClose();
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await onDelete(target!.id);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal open onClose={handleClose} title={error ? 'Suppression impossible' : title}>
      <div className="flex flex-col gap-5">
        {error ? (
          <p role="alert" className="text-sm text-[var(--color-ink)]">{error}</p>
        ) : (
          <p className="text-sm text-[var(--color-ink-soft)]">
            Supprimer « <strong className="text-[var(--color-ink)]">{target.name}</strong> » ? Cette action est définitive.
          </p>
        )}
        {error ? (
          <Button fullWidth onClick={handleClose}>
            Compris
          </Button>
        ) : (
          <div className="flex gap-3">
            <Button variant="ghost" fullWidth onClick={handleClose} disabled={deleting} className="bg-black/[0.04]">
              Annuler
            </Button>
            <Button variant="danger" fullWidth onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Suppression…' : 'Supprimer'}
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
