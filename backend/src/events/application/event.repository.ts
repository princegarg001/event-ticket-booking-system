import { type Event } from '../domain/event';

export const EVENT_REPOSITORY = Symbol('EventRepository');

export interface EventRepository {
  findById(id: string): Promise<Event | null>;
  findByCode(code: string): Promise<Event | null>;
  /** Inserts a new event. Throws EventCodeTakenError if the code is already used. */
  create(event: Event): Promise<void>;
}
