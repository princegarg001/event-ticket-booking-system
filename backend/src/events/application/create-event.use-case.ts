import { type Clock } from '../../shared/application/clock';
import { Money } from '../../shared/domain/money';
import { Event } from '../domain/event';
import { EventCode } from '../domain/event-code';
import { EventCodeTakenError } from '../domain/event.errors';
import { type EventRepository } from './event.repository';
import { toEventView, type EventView } from './event.view';

export interface CreateEventCommand {
  code: string;
  name: string;
  description?: string;
  venue: string;
  category: string;
  startsAt: Date;
  priceCents: number;
  totalSeats: number;
}

export class CreateEvent {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async execute(command: CreateEventCommand): Promise<EventView> {
    const code = EventCode.of(command.code);
    // Fast, friendly check; the unique index still settles a race between two admins.
    if (await this.events.findByCode(code.value)) {
      throw new EventCodeTakenError(code.value);
    }
    const event = Event.create(
      {
        code,
        name: command.name,
        description: command.description ?? '',
        venue: command.venue,
        category: command.category,
        startsAt: command.startsAt,
        price: Money.ofCents(command.priceCents),
        totalSeats: command.totalSeats,
      },
      this.clock.now(),
    );
    await this.events.create(event);
    return toEventView(event);
  }
}
