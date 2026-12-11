import { type Page, type PageRequest } from '../../shared/application/page';
import { type EventSearchCriteria } from '../application/event-search-criteria';
import { type EventRepository } from '../application/event.repository';
import { Event } from '../domain/event';
import {
  EventCodeTakenError,
  EventConcurrentlyModifiedError,
  EventNotFoundError,
} from '../domain/event.errors';

type Hook = () => Promise<void>;

/**
 * Mirrors the guarantees of the Prisma adapter (unique code, optimistic version check,
 * copy-on-read) for fast unit tests, plus hooks to simulate concurrent writers.
 */
export class InMemoryEventRepository implements EventRepository {
  protected readonly rows = new Map<string, Event>();
  private readonly eventsWithBookings = new Set<string>();
  private beforeUpdateHooks: Hook[] = [];
  private beforeDeleteHooks: Hook[] = [];
  private conflictForever = false;

  findById(id: string): Promise<Event | null> {
    return Promise.resolve(this.copy(this.rows.get(id)));
  }

  findByCode(code: string): Promise<Event | null> {
    return Promise.resolve(this.copy(this.withCode(code.toUpperCase())));
  }

  create(event: Event): Promise<void> {
    if (this.withCode(event.code.value)) {
      return Promise.reject(new EventCodeTakenError(event.code.value));
    }
    this.rows.set(event.id, this.copy(event)!);
    return Promise.resolve();
  }

  async update(event: Event): Promise<void> {
    await this.beforeUpdateHooks.shift()?.();
    const stored = this.rows.get(event.id);
    if (!stored) throw new EventNotFoundError();
    if (this.conflictForever || stored.version !== event.version) {
      throw new EventConcurrentlyModifiedError();
    }
    const clash = this.withCode(event.code.value);
    if (clash && clash.id !== event.id) throw new EventCodeTakenError(event.code.value);
    this.store(event);
  }

  async delete(event: Event): Promise<void> {
    await this.beforeDeleteHooks.shift()?.();
    const stored = this.rows.get(event.id);
    if (!stored) throw new EventNotFoundError();
    if (stored.version !== event.version) throw new EventConcurrentlyModifiedError();
    this.rows.delete(event.id);
  }

  hasActiveBookings(eventId: string): Promise<boolean> {
    return Promise.resolve(this.eventsWithBookings.has(eventId));
  }

  search(criteria: EventSearchCriteria, page: PageRequest): Promise<Page<Event>> {
    const matches = [...this.rows.values()]
      .filter((e) => matchesCriteria(e, criteria))
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.id.localeCompare(b.id));
    return Promise.resolve({
      items: matches.slice(page.offset, page.offset + page.limit).map((e) => this.copy(e)!),
      total: matches.length,
      ...page,
    });
  }

  /**
   * Applies `change` to the stored event as one indivisible step (bumping the version), the
   * in-memory equivalent of a conditional UPDATE. If `change` throws, nothing is stored.
   */
  mutate(id: string, change: (event: Event | null) => void): void {
    const stored = this.rows.get(id);
    const working = this.copy(stored);
    change(working);
    if (working) this.store(working);
  }

  async addSeats(eventId: string, count: number, now: Date): Promise<Event> {
    this.mutate(eventId, (event) => {
      if (!event) throw new EventNotFoundError();
      event.addSeats(count, now);
    });
    return (await this.findById(eventId))!;
  }

  // ---- test controls -------------------------------------------------------------------

  /** Runs `hook` right before the next update is applied — e.g. a competing write. */
  beforeNextUpdate(hook: Hook): void {
    this.beforeUpdateHooks.push(hook);
  }

  beforeNextDelete(hook: Hook): void {
    this.beforeDeleteHooks.push(hook);
  }

  markActiveBookings(eventId: string): void {
    this.eventsWithBookings.add(eventId);
  }

  alwaysConflictOnUpdate(): void {
    this.conflictForever = true;
  }

  /** Writes unconditionally, as another process would, bumping the version. */
  forceSave(event: Event): Promise<void> {
    this.store(event);
    return Promise.resolve();
  }

  // ---------------------------------------------------------------------------------------

  protected store(event: Event): void {
    this.rows.set(event.id, Event.restore({ ...event.snapshot(), version: event.version + 1 }));
  }

  private withCode(code: string): Event | undefined {
    return [...this.rows.values()].find((e) => e.code.value === code);
  }

  /** Stored aggregates are never shared with callers, just like rows in a database. */
  protected copy(event: Event | undefined): Event | null {
    return event ? Event.restore(event.snapshot()) : null;
  }
}

function matchesCriteria(event: Event, c: EventSearchCriteria): boolean {
  const startsAt = event.startsAt.getTime();
  const includes = (haystack: string, needle?: string) =>
    needle === undefined || haystack.toLowerCase().includes(needle.toLowerCase());
  return (
    startsAt > c.startsAfter.getTime() &&
    includes(event.name, c.name) &&
    includes(event.venue, c.venue) &&
    (c.category === undefined || event.category === c.category.toLowerCase()) &&
    (c.from === undefined || startsAt >= c.from.getTime()) &&
    (c.to === undefined || startsAt <= c.to.getTime()) &&
    (c.minPriceCents === undefined || event.price.cents >= c.minPriceCents) &&
    (c.maxPriceCents === undefined || event.price.cents <= c.maxPriceCents)
  );
}
