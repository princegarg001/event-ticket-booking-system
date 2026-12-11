import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { type Booking, type EventItem } from '@/lib/api/types';
import { messageOf } from '@/lib/errors';
import { formatDateTime, formatMoney, pluralise } from '@/lib/format';
import { newIdempotencyKey } from '@/lib/idempotency';

/** Codes that mean our copy of the event is stale: refresh listings so the UI catches up. */
const STALE_EVENT_CODES = new Set([
  'INSUFFICIENT_SEATS',
  'EVENT_ALREADY_STARTED',
  'EVENT_NOT_FOUND',
]);

export function BookingDialog({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [tickets, setTickets] = useState(1);
  // One key per booking attempt: retries (double clicks, flaky network) can never double-book.
  const [idempotencyKey] = useState(newIdempotencyKey);
  const max = event.availableSeats;

  const booking = useMutation({
    mutationFn: () => api.bookings.create({ eventId: event.id, tickets }, idempotencyKey),
    onSettled: (_data, error) => {
      if (!error || (error instanceof ApiError && STALE_EVENT_CODES.has(error.code))) {
        void queryClient.invalidateQueries({ queryKey: ['events'] });
      }
      if (!error) void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  const setCount = (value: number) =>
    setTickets(Math.min(max, Math.max(1, Math.trunc(value) || 1)));

  return (
    <Dialog
      open
      title={booking.isSuccess ? 'You’re going!' : `Book ${event.name}`}
      onClose={onClose}
    >
      {booking.isSuccess ? (
        <Confirmation booking={booking.data} onClose={onClose} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            booking.mutate();
          }}
          className="flex flex-col gap-5"
        >
          <p className="text-sm text-slate-500">
            {formatDateTime(event.startsAt)} · {event.venue}
          </p>
          {booking.isError && <Alert>{messageOf(booking.error)}</Alert>}

          <div className="flex items-center justify-between">
            <label htmlFor="ticket-count" className="text-sm font-medium text-slate-700">
              Tickets
            </label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                aria-label="Fewer tickets"
                disabled={tickets <= 1}
                onClick={() => setCount(tickets - 1)}
              >
                −
              </Button>
              <input
                id="ticket-count"
                type="number"
                inputMode="numeric"
                min={1}
                max={max}
                step={1}
                value={tickets}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-16 rounded-lg border-0 py-1.5 text-center text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-500"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                aria-label="More tickets"
                disabled={tickets >= max}
                onClick={() => setCount(tickets + 1)}
              >
                +
              </Button>
            </div>
          </div>
          <p className="-mt-3 text-right text-xs text-slate-500">
            {pluralise(max, 'seat')} available
          </p>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-sm text-slate-600">
              {tickets} × {formatMoney(event.priceCents)}
            </span>
            <span className="text-xl font-semibold text-slate-900" data-testid="booking-total">
              {formatMoney(event.priceCents * tickets)}
            </span>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={booking.isPending}>
              Confirm booking
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

function Confirmation({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <Alert tone="success">
        {pluralise(booking.tickets, 'ticket')} booked for {formatMoney(booking.totalCents)}.
      </Alert>
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          Keep browsing
        </Button>
        <Link
          to="/bookings"
          className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
        >
          View my bookings
        </Link>
      </div>
    </div>
  );
}
