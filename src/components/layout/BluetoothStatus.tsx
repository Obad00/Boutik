import { Bluetooth, BluetoothConnected, Loader2 } from 'lucide-react';
import { usePrinterStore, printerSupported } from '../../store/printerStore';

export function BluetoothStatus({ variant = 'light', compact = false }: { variant?: 'light' | 'dark'; compact?: boolean }) {
  const isConnected = usePrinterStore((s) => s.isConnected);
  const isConnecting = usePrinterStore((s) => s.isConnecting);
  const deviceName = usePrinterStore((s) => s.deviceName);
  const connect = usePrinterStore((s) => s.connect);
  const disconnect = usePrinterStore((s) => s.disconnect);

  if (!printerSupported) return null;

  const dark = variant === 'dark';

  function handleClick() {
    if (isConnected) {
      disconnect();
    } else if (!isConnecting) {
      connect();
    }
  }

  return (
    <button
      onClick={handleClick}
      className={`tap-scale flex items-center gap-2 min-h-11 rounded-xl font-semibold ${compact ? 'min-w-11 justify-center text-xs' : 'px-3 text-xs'} ${
        isConnected
          ? 'bg-[var(--color-cash-in-soft)] text-[var(--color-cash-in)]'
          : dark
            ? 'bg-white/10 text-white/80'
            : 'text-[var(--color-ink-soft)] hover:bg-black/5'
      }`}
      aria-label={isConnected ? 'Imprimante connectée' : 'Connecter une imprimante Bluetooth'}
      title={isConnected ? `Imprimante connectée — ${deviceName}` : 'Connecter une imprimante Bluetooth'}
    >
      {isConnecting ? (
        <Loader2 size={compact ? 18 : 16} className="animate-spin" />
      ) : isConnected ? (
        <BluetoothConnected size={compact ? 18 : 16} />
      ) : (
        <Bluetooth size={compact ? 18 : 16} />
      )}
      {!compact && (
        <span className="truncate max-w-[7rem]">
          {isConnecting ? 'Connexion…' : isConnected ? deviceName ?? 'Imprimante' : 'Imprimante'}
        </span>
      )}
    </button>
  );
}
