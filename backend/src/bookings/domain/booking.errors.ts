import { ConcurrencyConflictError, DomainError } from '../../shared/domain/domain-error';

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

export class IdempotencyKeyReusedError extends DomainError {
  readonly kind = 'rule_violation';
  readonly code = 'IDEMPOTENCY_KEY_REUSED';

  constructor() {
    super('This Idempotency-Key was already used for a different booking request');
  }
}

/** Raised by persistence when (user, idempotency key) already exists. Never reaches clients. */
export class DuplicateIdempotencyKeyError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'DUPLICATE_IDEMPOTENCY_KEY';

  constructor() {
    super('A booking with this idempotency key already exists');
  }
}

export class BookingNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'BOOKING_NOT_FOUND';

  constructor() {
    super('Booking not found');
  }
}

export class NotBookingOwnerError extends DomainError {
  readonly kind = 'forbidden';
  readonly code = 'NOT_BOOKING_OWNER';

  constructor() {
    super('Only the person who made a booking can cancel it');
  }
}

export class CancellationWindowClosedError extends DomainError {
  readonly kind = 'rule_violation';
  readonly code = 'CANCELLATION_WINDOW_CLOSED';

  constructor() {
    super('A booking cannot be cancelled once its event has started');
  }
}

export class BookingAlreadyCancelledError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'BOOKING_ALREADY_CANCELLED';

  constructor() {
    super('This booking has already been cancelled');
  }
}

/** The guarded cancel found the booking or event changed since it was read. Retryable. */
export class BookingCancellationConflictError extends ConcurrencyConflictError {
  readonly code = 'BOOKING_CANCELLATION_CONFLICT';

  constructor() {
    super('The booking changed while cancelling; please retry');
  }
}
