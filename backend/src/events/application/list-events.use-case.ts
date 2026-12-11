import { type Clock } from '../../shared/application/clock';
import { mapPage, type Page, type PageRequest } from '../../shared/application/page';
import { type EventRepository } from './event.repository';
import { toEventView, type EventView } from './event.view';

export class ListEvents {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async execute(page: PageRequest): Promise<Page<EventView>> {
    const result = await this.events.search({ startsAfter: this.clock.now() }, page);
    return mapPage(result, toEventView);
  }
}
