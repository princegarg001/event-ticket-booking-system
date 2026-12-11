import { type EventItem } from '@/lib/api/types';

export type Availability = { bookable: true } | { bookable: false; reason: 'sold-out' | 'started' };

/** Mirrors the server's rules for display only; the API remains the authority. */
export function availabilityOf(event: EventItem, now: Date = new Date()): Availability {
  if (new Date(event.startsAt).getTime() <= now.getTime())
    return { bookable: false, reason: 'started' };
  if (event.soldOut || event.availableSeats <= 0) return { bookable: false, reason: 'sold-out' };
  return { bookable: true };
}
