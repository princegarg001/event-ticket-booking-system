import { Button } from '@/components/ui/Button';
import { type Booking } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { formatDateTime, formatMoney, pluralise } from '@/lib/format';

export function BookingRow({ booking, onCancel }: { booking: Booking; onCancel: () => void }) {
  const cancelled = booking.status === 'CANCELLED';
  return (
    <li className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3
            className={cn(
              'truncate font-semibold',
              cancelled ? 'text-slate-400 line-through' : 'text-slate-900',
            )}
          >
            {booking.event.name}
          </h3>
          <span
            className={cn(
              'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium',
              cancelled ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700',
            )}
          >
            {cancelled ? 'Cancelled' : 'Confirmed'}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          <time dateTime={booking.event.startsAt}>{formatDateTime(booking.event.startsAt)}</time> ·{' '}
          {booking.event.venue}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {pluralise(booking.tickets, 'ticket')} × {formatMoney(booking.unitPriceCents)} ={' '}
          <span className="font-semibold text-slate-900">{formatMoney(booking.totalCents)}</span>
        </p>
      </div>
      {booking.cancellable && (
        <Button variant="secondary" size="sm" onClick={onCancel}>
          Cancel booking
        </Button>
      )}
    </li>
  );
}
