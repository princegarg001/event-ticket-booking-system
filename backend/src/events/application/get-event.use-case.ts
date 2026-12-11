import { EventNotFoundError } from '../domain/event.errors';
import { type EventRepository } from './event.repository';
import { toEventView, type EventView } from './event.view';

export class GetEvent {
  constructor(private readonly events: EventRepository) {}

  async execute(id: string): Promise<EventView> {
    const event = await this.events.findById(id);
    if (!event) throw new EventNotFoundError();
    return toEventView(event);
  }
}
