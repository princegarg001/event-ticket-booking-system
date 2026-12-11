import { type Clock } from '../../shared/application/clock';
import { Money } from '../../shared/domain/money';
import { type EventChanges } from '../domain/event';
import { EventCode } from '../domain/event-code';
import { EventCodeTakenError, EventNotFoundError } from '../domain/event.errors';
import { type EventRepository } from './event.repository';
import { toEventView, type EventView } from './event.view';
import { retryOnConflict } from '../../shared/application/retry-on-conflict';

export interface UpdateEventCommand {
  code?: string;
  name?: string;
  description?: string;
  venue?: string;
  category?: string;
  startsAt?: Date;
  priceCents?: number;
  totalSeats?: number;
}

export class UpdateEvent {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  execute(id: string, command: UpdateEventCommand): Promise<EventView> {
    const changes = toChanges(command);
    return retryOnConflict(async () => {
      const event = await this.events.findById(id);
      if (!event) throw new EventNotFoundError();

      if (changes.code && !changes.code.equals(event.code)) {
        const holder = await this.events.findByCode(changes.code.value);
        if (holder && holder.id !== id) throw new EventCodeTakenError(changes.code.value);
      }

      event.update(changes, this.clock.now());
      await this.events.update(event);
      return toEventView(event);
    });
  }
}

function toChanges(command: UpdateEventCommand): EventChanges {
  const { code, priceCents, ...rest } = command;
  return {
    ...rest,
    code: code === undefined ? undefined : EventCode.of(code),
    price: priceCents === undefined ? undefined : Money.ofCents(priceCents),
  };
}
