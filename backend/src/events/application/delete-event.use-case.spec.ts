import { EventHasActiveBookingsError, EventNotFoundError } from '../domain/event.errors';
import { anEvent } from '../testing/event-builder';
import { InMemoryEventRepository } from '../testing/in-memory-event.repository';
import { DeleteEvent } from './delete-event.use-case';

describe('DeleteEvent', () => {
  let events: InMemoryEventRepository;
  let deleteEvent: DeleteEvent;

  beforeEach(() => {
    events = new InMemoryEventRepository();
    deleteEvent = new DeleteEvent(events);
  });

  it('removes an event without confirmed bookings', async () => {
    const event = anEvent();
    await events.create(event);

    await deleteEvent.execute(event.id);

    expect(await events.findById(event.id)).toBeNull();
  });

  it('refuses to delete an event that still has confirmed bookings', async () => {
    const event = anEvent();
    await events.create(event);
    events.markActiveBookings(event.id);

    await expect(deleteEvent.execute(event.id)).rejects.toBeInstanceOf(EventHasActiveBookingsError);
    expect(await events.findById(event.id)).not.toBeNull();
  });

  it('re-checks when a booking lands between the check and the delete', async () => {
    const event = anEvent();
    await events.create(event);
    events.beforeNextDelete(async () => {
      events.markActiveBookings(event.id);
      await events.forceSave((await events.findById(event.id))!); // the booking bumps the version
    });

    await expect(deleteEvent.execute(event.id)).rejects.toBeInstanceOf(EventHasActiveBookingsError);
  });

  it('reports an unknown event', async () => {
    await expect(deleteEvent.execute(anEvent().id)).rejects.toBeInstanceOf(EventNotFoundError);
  });
});
