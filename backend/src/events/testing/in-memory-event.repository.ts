import { type EventRepository } from '../application/event.repository';
import { Event } from '../domain/event';
import { EventCodeTakenError } from '../domain/event.errors';

/** Mirrors the guarantees of the Prisma adapter (unique code, copy-on-read) for unit tests. */
export class InMemoryEventRepository implements EventRepository {
  protected readonly rows = new Map<string, Event>();

  findById(id: string): Promise<Event | null> {
    return Promise.resolve(this.copy(this.rows.get(id)));
  }

  findByCode(code: string): Promise<Event | null> {
    const match = [...this.rows.values()].find((e) => e.code.value === code.toUpperCase());
    return Promise.resolve(this.copy(match));
  }

  create(event: Event): Promise<void> {
    if ([...this.rows.values()].some((e) => e.code.equals(event.code))) {
      return Promise.reject(new EventCodeTakenError(event.code.value));
    }
    this.rows.set(event.id, this.copy(event)!);
    return Promise.resolve();
  }

  /** Stored aggregates are never shared with callers, just like rows in a database. */
  protected copy(event: Event | undefined): Event | null {
    return event ? Event.restore(event.snapshot()) : null;
  }
}
