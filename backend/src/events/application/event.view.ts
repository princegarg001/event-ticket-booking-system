import { type Event } from '../domain/event';

/** The read model returned by the API. Prices are integer cents. */
export interface EventView {
  id: string;
  code: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  startsAt: string;
  priceCents: number;
  totalSeats: number;
  availableSeats: number;
  soldOut: boolean;
}

export function toEventView(event: Event): EventView {
  return {
    id: event.id,
    code: event.code.value,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    priceCents: event.price.cents,
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    soldOut: event.availableSeats === 0,
  };
}
