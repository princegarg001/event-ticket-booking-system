import { type Booking } from '../domain/booking';

export const BOOKING_REPOSITORY = Symbol('BookingRepository');

export interface BookingRepository {
  /**
   * In one atomic step: takes `booking.tickets` seats from the event — only if that many are
   * still free, the event has not started at `booking.createdAt`, and its price still equals
   * `booking.unitPrice` — and stores the booking. Throws SeatReservationConflictError when
   * the guard fails, in which case nothing is written.
   */
  placeWithSeatReservation(booking: Booking): Promise<void>;
  findById(id: string): Promise<Booking | null>;
}
