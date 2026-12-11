import { type Event } from '../../events/domain/event';
import { type Booking, type BookingStatus } from '../domain/booking';

export interface BookedEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  startsAt: string;
}

export interface BookingView {
  id: string;
  eventId: string;
  event: BookedEventSummary;
  tickets: number;
  unitPriceCents: number;
  totalCents: number;
  status: BookingStatus;
  createdAt: string;
  cancelledAt: string | null;
  /** Precomputed so clients do not re-implement the rule: confirmed and not yet started. */
  cancellable: boolean;
}

export function summariseEvent(event: Event): BookedEventSummary {
  return {
    id: event.id,
    code: event.code.value,
    name: event.name,
    venue: event.venue,
    startsAt: event.startsAt.toISOString(),
  };
}

export function toBookingView(booking: Booking, event: BookedEventSummary, now: Date): BookingView {
  return {
    id: booking.id,
    eventId: booking.eventId,
    event,
    tickets: booking.tickets.value,
    unitPriceCents: booking.unitPrice.cents,
    totalCents: booking.total.cents,
    status: booking.status,
    createdAt: booking.createdAt.toISOString(),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    cancellable: booking.status === 'CONFIRMED' && new Date(event.startsAt) > now,
  };
}
