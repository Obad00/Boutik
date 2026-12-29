import { Button } from './Button';
import { Notice } from './Notice';

interface Props {
  /** Bouton normal, ex. « Enregistrer ». */
  label: string;
  disabled: boolean;
  isBusy: boolean;
  isUnconfirmed: boolean;
  /** Refus du serveur ou panne de réseau. */
  message: string | null;
  onSubmit: () => void;
  onModify: () => void;
}

/** Bas d'un formulaire dont l'opération ne doit compter qu'une fois. */
export function OnceActions({ label, disabled, isBusy, isUnconfirmed, message, onSubmit, onModify }: Props) {
  return (
    <div className="flex flex-col gap-3">
      {isUnconfirmed && (
        <Notice>
          <p className="font-semibold">Opération non confirmée</p>
          <p>Vérifie ton réseau et réessaie. Elle ne sera pas comptée deux fois.</p>
        </Notice>
      )}
      {message && <Notice>{message}</Notice>}
      <Button size="lg" fullWidth onClick={onSubmit} disabled={isBusy || disabled}>
        {isBusy ? 'Enregistrement…' : isUnconfirmed ? 'Réessayer' : label}
      </Button>
      {isUnconfirmed && (
        <Button variant="ghost" fullWidth onClick={onModify}>
          Modifier
        </Button>
      )}
    </div>
  );
}
