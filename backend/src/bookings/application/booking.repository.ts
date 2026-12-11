import { type Page, type PageRequest } from '../../shared/application/page';
import { type Booking, type BookingStatus } from '../domain/booking';
import { type BookedEventSummary } from './booking.view';

export interface BookingWithEvent {
  booking: Booking;
  event: BookedEventSummary;
}

export const BOOKING_REPOSITORY = Symbol('BookingRepository');

export interface BookingRepository {
  /**
   * In one atomic step: takes `booking.tickets` seats from the event — only if that many are
   * still free, the event has not started at `booking.createdAt`, and its price still equals
   * `booking.unitPrice` — and stores the booking. Nothing is written when it fails:
   *  - SeatReservationConflictError when the guard no longer holds (retryable);
   *  - DuplicateIdempotencyKeyError when the user already used `booking.idempotencyKey`.
   */
  placeWithSeatReservation(booking: Booking): Promise<void>;
  /**
   * Persists a booking that `Booking.cancel` has just cancelled and returns its seats to the
   * event, atomically — only if the stored booking is still CONFIRMED and the event has not
   * started at `booking.cancelledAt`. Throws BookingCancellationConflictError otherwise.
   */
  cancelWithSeatRelease(booking: Booking): Promise<void>;
  findById(id: string): Promise<Booking | null>;
  findByIdempotencyKey(userId: string, key: string): Promise<Booking | null>;
  /** A user's bookings with their event summaries, newest first. */
  listForUser(
    userId: string,
    page: PageRequest,
    status?: BookingStatus,
  ): Promise<Page<BookingWithEvent>>;
}
