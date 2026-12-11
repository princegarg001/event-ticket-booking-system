import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSpinner } from '@/components/ui/PageSpinner';
import { Pagination } from '@/components/ui/Pagination';
import { AddSeatsForm } from '@/features/admin/AddSeatsForm';
import { EventForm } from '@/features/admin/EventForm';
import { changedFields } from '@/features/admin/event-form-values';
import { api } from '@/lib/api/endpoints';
import { type EventItem } from '@/lib/api/types';
import { messageOf } from '@/lib/errors';
import { formatDateTime, formatMoney } from '@/lib/format';

const PAGE_SIZE = 20;

type Panel =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

export function AdminEventsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [notice, setNotice] = useState<string>();

  const filters = { limit: PAGE_SIZE, offset: page * PAGE_SIZE };
  const events = useQuery({
    queryKey: ['events', 'admin', filters],
    queryFn: ({ signal }) => api.events.search(filters, signal),
    placeholderData: keepPreviousData,
  });

  const done = (message: string) => {
    setPanel(null);
    setNotice(message);
    void queryClient.invalidateQueries({ queryKey: ['events'] });
  };

  const remove = useMutation({
    mutationFn: (id: string) => api.events.remove(id),
    onSuccess: () => done('Event deleted.'),
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Manage events</h1>
          <p className="mt-1 text-slate-500">Create, edit and grow capacity for upcoming events.</p>
        </div>
        <Button onClick={() => setPanel({ kind: 'create' })}>New event</Button>
      </div>

      {notice && (
        <Alert tone="success" className="mt-6">
          {notice}
        </Alert>
      )}

      <section className="mt-6">
        {events.isError ? (
          <Alert>{messageOf(events.error)}</Alert>
        ) : events.isPending ? (
          <PageSpinner />
        ) : events.data.items.length === 0 ? (
          <EmptyState
            title="No upcoming events"
            action={
              <Button onClick={() => setPanel({ kind: 'create' })}>Create the first one</Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl bg-white shadow-card ring-1 ring-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Event
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Starts
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Seats
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.data.items.map((event) => (
                  <tr key={event.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{event.name}</div>
                      <div className="text-xs text-slate-500">
                        {event.code} · {event.venue}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDateTime(event.startsAt)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-900">
                      {formatMoney(event.priceCents)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600">
                      {event.availableSeats} / {event.totalSeats}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPanel({ kind: 'edit', event })}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPanel({ kind: 'seats', event })}
                        >
                          Add seats
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600"
                          onClick={() => setPanel({ kind: 'delete', event })}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {events.data && (
          <Pagination page={page} pageSize={PAGE_SIZE} total={events.data.total} onPage={setPage} />
        )}
      </section>

      <Dialog open={panel?.kind === 'create'} title="New event" onClose={() => setPanel(null)}>
        <EventForm
          submitLabel="Create event"
          onCancel={() => setPanel(null)}
          onSubmit={async (input) => {
            await api.events.create(input);
            done(`Created ${input.name}.`);
          }}
        />
      </Dialog>

      {panel?.kind === 'edit' && (
        <Dialog open title={`Edit ${panel.event.name}`} onClose={() => setPanel(null)}>
          <EventForm
            initial={panel.event}
            submitLabel="Save changes"
            onCancel={() => setPanel(null)}
            onSubmit={async (input) => {
              const changes = changedFields(panel.event, input);
              if (Object.keys(changes).length > 0) await api.events.update(panel.event.id, changes);
              done('Changes saved.');
            }}
          />
        </Dialog>
      )}

      {panel?.kind === 'seats' && (
        <Dialog open title={`Add seats to ${panel.event.name}`} onClose={() => setPanel(null)}>
          <AddSeatsForm
            onCancel={() => setPanel(null)}
            onSubmit={async (count) => {
              await api.events.addSeats(panel.event.id, count);
              done(`Added ${count} seats.`);
            }}
          />
        </Dialog>
      )}

      <ConfirmDialog
        open={panel?.kind === 'delete'}
        title="Delete this event?"
        confirmLabel="Delete event"
        pending={remove.isPending}
        error={remove.isError ? messageOf(remove.error) : undefined}
        onConfirm={() => panel?.kind === 'delete' && remove.mutate(panel.event.id)}
        onClose={() => {
          setPanel(null);
          remove.reset();
        }}
      >
        {panel?.kind === 'delete' && (
          <>
            <strong>{panel.event.name}</strong> will be removed. Events with confirmed bookings
            cannot be deleted.
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}
