import { EventHasActiveBookingsError, EventNotFoundError } from '../domain/event.errors';
import { type EventRepository } from './event.repository';
import { retryOnConflict } from '../../shared/application/retry-on-conflict';

export class DeleteEvent {
  constructor(private readonly events: EventRepository) {}

  execute(id: string): Promise<void> {
    return retryOnConflict(async () => {
      const event = await this.events.findById(id);
      if (!event) throw new EventNotFoundError();
      if (await this.events.hasActiveBookings(id)) throw new EventHasActiveBookingsError();
      // Conditional on the version we read: any booking since then bumps it and forces a re-check.
      await this.events.delete(event);
    });
  }
}
