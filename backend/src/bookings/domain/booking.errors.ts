import { ConcurrencyConflictError } from '../../shared/domain/domain-error';

/**
 * The atomic seat reservation found the event changed since it was read (fewer seats,
 * started, a new price or deleted). The use case re-reads and decides what that means.
 */
export class SeatReservationConflictError extends ConcurrencyConflictError {
  readonly code = 'SEAT_RESERVATION_CONFLICT';

  constructor() {
    super('Seat availability changed while booking; please retry');
  }
}
