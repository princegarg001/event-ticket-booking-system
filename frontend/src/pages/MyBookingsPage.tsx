import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSpinner } from '@/components/ui/PageSpinner';
import { Pagination } from '@/components/ui/Pagination';
import { BookingRow } from '@/features/bookings/BookingRow';
import { api } from '@/lib/api/endpoints';
import { type Booking, type BookingStatus } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { messageOf } from '@/lib/errors';
import { formatMoney, pluralise } from '@/lib/format';

const PAGE_SIZE = 10;
const TABS: Array<{ label: string; status?: BookingStatus }> = [
  { label: 'All' },
  { label: 'Confirmed', status: 'CONFIRMED' },
  { label: 'Cancelled', status: 'CANCELLED' },
];

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<BookingStatus | undefined>();
  const [page, setPage] = useState(0);
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const params = { status, limit: PAGE_SIZE, offset: page * PAGE_SIZE };
  const bookings = useQuery({
    queryKey: ['bookings', 'mine', params],
    queryFn: () => api.bookings.mine(params),
    placeholderData: keepPreviousData,
  });

  const cancel = useMutation({
    mutationFn: (id: string) => api.bookings.cancel(id),
    onSuccess: () => {
      setToCancel(null);
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] }); // seats came back
    },
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">My bookings</h1>

      <div
        role="tablist"
        aria-label="Filter bookings"
        className="mt-6 flex gap-1 rounded-lg bg-slate-100 p-1"
      >
        {TABS.map((tab) => (
          <button
            key={tab.label}
            role="tab"
            aria-selected={status === tab.status}
            onClick={() => {
              setStatus(tab.status);
              setPage(0);
            }}
            className={cn(
              'flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              status === tab.status
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="mt-6" aria-live="polite">
        {bookings.isError ? (
          <Alert className="flex items-center justify-between gap-4">
            <span>{messageOf(bookings.error)}</span>
            <Button variant="secondary" size="sm" onClick={() => void bookings.refetch()}>
              Try again
            </Button>
          </Alert>
        ) : bookings.isPending ? (
          <PageSpinner label="Loading your bookings…" />
        ) : bookings.data.items.length === 0 ? (
          <EmptyState
            title={status ? `No ${status.toLowerCase()} bookings` : 'No bookings yet'}
            action={
              <Link to="/" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                Browse upcoming events
              </Link>
            }
          />
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {bookings.data.items.map((booking) => (
                <BookingRow
                  key={booking.id}
                  booking={booking}
                  onCancel={() => setToCancel(booking)}
                />
              ))}
            </ul>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={bookings.data.total}
              onPage={setPage}
            />
          </>
        )}
      </section>

      <ConfirmDialog
        open={toCancel !== null}
        title="Cancel this booking?"
        confirmLabel="Cancel booking"
        pending={cancel.isPending}
        error={cancel.isError ? messageOf(cancel.error) : undefined}
        onConfirm={() => toCancel && cancel.mutate(toCancel.id)}
        onClose={() => {
          setToCancel(null);
          cancel.reset();
        }}
      >
        {toCancel && (
          <>
            {pluralise(toCancel.tickets, 'ticket')} for <strong>{toCancel.event.name}</strong> (
            {formatMoney(toCancel.totalCents)}) will be released to other guests.
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}
