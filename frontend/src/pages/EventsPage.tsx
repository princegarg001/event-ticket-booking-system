import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { useAuth } from '@/features/auth/useAuth';
import { BookingDialog } from '@/features/bookings/BookingDialog';
import { BookButton } from '@/features/events/BookButton';
import { EventCard } from '@/features/events/EventCard';
import { EventFiltersBar } from '@/features/events/EventFiltersBar';
import { PAGE_SIZE, toApiFilters, useEventFilters } from '@/features/events/useEventFilters';
import { api } from '@/lib/api/endpoints';
import { type EventItem } from '@/lib/api/types';
import { messageOf } from '@/lib/errors';
import { pluralise } from '@/lib/format';

export function EventsPage() {
  const { form, page, update, reset } = useEventFilters();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [selected, setSelected] = useState<EventItem | null>(null);

  const startBooking = (event: EventItem) => {
    if (user) setSelected(event);
    else navigate('/login', { state: { from: location.pathname + location.search } });
  };
  const filters = toApiFilters(form, page);
  const query = useQuery({
    queryKey: ['events', filters],
    queryFn: ({ signal }) => api.events.search(filters, signal),
    placeholderData: keepPreviousData, // keep showing the last results while the next load
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Upcoming events</h1>
        <p className="mt-1 text-slate-500">Find something worth leaving the house for.</p>
      </header>

      <EventFiltersBar value={form} onChange={update} onReset={reset} />

      <section aria-live="polite" aria-busy={query.isFetching} className="mt-6">
        {query.isError ? (
          <Alert className="flex items-center justify-between gap-4">
            <span>{messageOf(query.error)}</span>
            <Button variant="secondary" size="sm" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </Alert>
        ) : query.isPending ? (
          <EventGridSkeleton />
        ) : query.data.items.length === 0 ? (
          <EmptyState
            title="No events match"
            action={
              <Button variant="secondary" onClick={reset}>
                Clear filters
              </Button>
            }
          >
            Try a different search or widen the date and price range.
          </EmptyState>
        ) : (
          <>
            <p className="mb-4 text-sm text-slate-500">
              {pluralise(query.data.total, 'event')} found
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {query.data.items.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  action={<BookButton event={event} onBook={() => startBooking(event)} />}
                />
              ))}
            </div>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={query.data.total}
              onPage={(p) => update({ page: p })}
            />
          </>
        )}
      </section>

      {selected && <BookingDialog event={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function EventGridSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-56 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
      ))}
    </div>
  );
}
