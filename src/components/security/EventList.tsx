import type { SecurityEvent } from '../../types';
import { eventLabel, whenLabel } from '../../lib/security';
import { APP_NAME } from '../../lib/constants';

export function EventList({ events }: { events: SecurityEvent[] }) {
  if (events.length === 0) return <p className="text-sm text-[var(--color-ink-soft)]">Rien pour l'instant.</p>;
  return (
    <ul className="flex flex-col divide-y divide-[var(--color-border)]">
      {events.map((event, i) => (
        <li key={i} className="py-2.5 flex items-baseline justify-between gap-3 text-sm">
          <span>
            <span className="font-medium">{eventLabel(event)}</span>
            <span className="text-[var(--color-ink-soft)]"> par {event.actor === 'shop' ? 'la boutique' : APP_NAME}</span>
          </span>
          <span className="text-xs text-[var(--color-ink-soft)] shrink-0">{whenLabel(event.created_at)}</span>
        </li>
      ))}
    </ul>
  );
}
