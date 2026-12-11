import { type Clock } from '../../shared/application/clock';
import { mapPage, type Page, type PageRequest } from '../../shared/application/page';
import { InvalidValueError } from '../../shared/domain/domain-error';
import { type EventSearchCriteria } from './event-search-criteria';
import { type EventRepository } from './event.repository';
import { toEventView, type EventView } from './event.view';

export type EventSearchFilters = Omit<EventSearchCriteria, 'startsAfter'>;

/** Browsing and searching are one operation: no filters simply means "everything upcoming". */
export class SearchEvents {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async execute(filters: EventSearchFilters, page: PageRequest): Promise<Page<EventView>> {
    const { from, to, minPriceCents, maxPriceCents } = filters;
    if (from && to && from.getTime() > to.getTime()) {
      throw new InvalidValueError('"from" must not be after "to"');
    }
    if (
      minPriceCents !== undefined &&
      maxPriceCents !== undefined &&
      minPriceCents > maxPriceCents
    ) {
      throw new InvalidValueError('"minPriceCents" must not exceed "maxPriceCents"');
    }
    const criteria: EventSearchCriteria = {
      ...filters,
      name: nonBlank(filters.name),
      venue: nonBlank(filters.venue),
      category: nonBlank(filters.category)?.toLowerCase(),
      startsAfter: this.clock.now(),
    };
    return mapPage(await this.events.search(criteria, page), toEventView);
  }
}

function nonBlank(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
