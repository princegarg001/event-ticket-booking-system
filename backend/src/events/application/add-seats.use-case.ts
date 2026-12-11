import { type Clock } from '../../shared/application/clock';
import { InvalidValueError } from '../../shared/domain/domain-error';
import { type EventRepository } from './event.repository';
import { toEventView, type EventView } from './event.view';

export class AddSeats {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async execute(eventId: string, count: number): Promise<EventView> {
    if (!Number.isSafeInteger(count) || count < 1) {
      throw new InvalidValueError('Seats to add must be a whole number of at least 1');
    }
    // A pure increment: applied atomically in storage, so it never conflicts with bookings.
    const event = await this.events.addSeats(eventId, count, this.clock.now());
    return toEventView(event);
  }
}
