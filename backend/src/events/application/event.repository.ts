import { type Page, type PageRequest } from '../../shared/application/page';
import { type Event } from '../domain/event';
import { type EventSearchCriteria } from './event-search-criteria';

export const EVENT_REPOSITORY = Symbol('EventRepository');

export interface EventRepository {
  findById(id: string): Promise<Event | null>;
  findByCode(code: string): Promise<Event | null>;
  /** Inserts a new event. Throws EventCodeTakenError if the code is already used. */
  create(event: Event): Promise<void>;
  /**
   * Saves an edited event only if nobody changed it since it was read (`event.version`),
   * then bumps the version. Throws EventConcurrentlyModifiedError when the check fails,
   * EventNotFoundError when it no longer exists, EventCodeTakenError on a code clash.
   */
  update(event: Event): Promise<void>;
  /** Deletes the event only if it is still at `event.version` (same contract as update). */
  delete(event: Event): Promise<void>;
  /** True while any CONFIRMED booking exists for the event. */
  hasActiveBookings(eventId: string): Promise<boolean>;
  /** Matching events ordered by start time (then id, for stable pages). */
  search(criteria: EventSearchCriteria, page: PageRequest): Promise<Page<Event>>;
  /**
   * Atomically adds `count` seats to both capacity and availability, provided the event has
   * not started at `now`. Returns the updated event. Throws EventNotFoundError or
   * EventAlreadyStartedError.
   */
  addSeats(eventId: string, count: number, now: Date): Promise<Event>;
}
