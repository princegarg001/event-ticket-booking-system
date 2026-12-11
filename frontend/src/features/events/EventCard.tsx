import { type ReactNode } from 'react';
import { type EventItem } from '@/lib/api/types';
import { formatDateTime, formatMoney, pluralise } from '@/lib/format';
import { cn } from '@/lib/cn';

function SeatsBadge({ event }: { event: EventItem }) {
  if (event.soldOut) {
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        Sold out
      </span>
    );
  }
  const low = event.availableSeats <= Math.max(5, Math.ceil(event.totalSeats * 0.1));
  return (
    <span
      className={cn(
        'rounded-full px-2.5 py-0.5 text-xs font-medium',
        low ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700',
      )}
    >
      {low
        ? `Only ${pluralise(event.availableSeats, 'seat')} left`
        : `${pluralise(event.availableSeats, 'seat')} left`}
    </span>
  );
}

export function EventCard({ event, action }: { event: EventItem; action: ReactNode }) {
  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200 transition-shadow hover:shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium capitalize text-brand-700">
          {event.category}
        </span>
        <SeatsBadge event={event} />
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-snug text-slate-900">{event.name}</h3>
      <dl className="mt-2 space-y-1 text-sm text-slate-600">
        <div>
          <dt className="sr-only">When</dt>
          <dd>
            <time dateTime={event.startsAt}>{formatDateTime(event.startsAt)}</time>
          </dd>
        </div>
        <div>
          <dt className="sr-only">Where</dt>
          <dd>{event.venue}</dd>
        </div>
      </dl>
      {event.description && (
        <p className="mt-3 line-clamp-2 text-sm text-slate-500">{event.description}</p>
      )}
      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <p className="text-lg font-semibold text-slate-900">
          {formatMoney(event.priceCents)}
          <span className="text-xs font-normal text-slate-500"> / ticket</span>
        </p>
        {action}
      </div>
    </article>
  );
}
