# Domain model

The domain is small and strict: three aggregates, four value objects, and a family of errors
that each name exactly one broken rule.

```mermaid Aggregates and value objects
classDiagram
  direction LR
  class Event {
    +id
    +code: EventCode
    +name, venue, category
    +startsAt: Date
    +price: Money
    +totalSeats
    +availableSeats
    +version
    +isSoldOut
    +soldSeats
    +create(input, now)$ Event
    +book(tickets, now) Money
    +releaseSeats(tickets, now)
    +addSeats(count, now)
    +update(changes, now)
    +hasStarted(now) bool
  }
  class Booking {
    +id
    +userId
    +eventId
    +tickets: TicketCount
    +unitPrice: Money
    +total: Money
    +status: CONFIRMED | CANCELLED
    +createdAt
    +cancelledAt
    +idempotencyKey
    +place(user, event, tickets, now, key)$ Booking
    +cancel(requesterId, eventStartsAt, now)
  }
  class User {
    +id
    +email: Email
    +name
    +passwordHash
    +role: USER | ADMIN
    +register(email, name, hash)$ User
    +isAdmin
  }
  class TicketCount {
    +value: int ≥ 1
    +of(n)$ TicketCount
  }
  class Money {
    +cents: int ≥ 0
    +ofCents(n)$ Money
    +times(q) Money
    +equals(m) bool
  }
  class EventCode {
    +value: normalised
    +of(raw)$ EventCode
    +equals(c) bool
  }
  class Email {
    +value: lower-cased
    +of(raw)$ Email
  }
  Event *-- EventCode
  Event *-- Money : price
  Booking *-- TicketCount
  Booking *-- Money : unitPrice, total
  User *-- Email
  Booking ..> Event : placed against
  Booking ..> User : owned by
```

## Invariants

| Aggregate | Invariant | Guarded by |
|---|---|---|
| `Event` | `0 ≤ availableSeats ≤ totalSeats` | `book`, `releaseSeats`, `update` + DB `CHECK` |
| `Event` | Capacity never drops below seats sold | `update` → `SEATS_BELOW_SOLD` |
| `Event` | No booking or added seats once started | `book`, `addSeats` → `EVENT_ALREADY_STARTED` |
| `Booking` | `total = unitPrice × tickets`, frozen at purchase | `place` + DB `CHECK` |
| `Booking` | Only the owner cancels, before start, once | `cancel` → three distinct errors |
| `TicketCount` | Whole number, at least 1 | `of` → `INVALID_VALUE` |
| `Money` | Integer cents, never negative | `ofCents` → `INVALID_VALUE` |

`Booking.place` asks the event to `book` the tickets. The event returns the unit price it was
booked at, which the booking freezes. Domain checks run first for precise error messages, then
the database statement re-checks them atomically (see [Booking under concurrency](/flows/booking)).

## Booking lifecycle

```mermaid Booking states
stateDiagram-v2
  direction TB
  [*] --> Requested: POST /bookings
  Requested --> Rejected: invalid count · sold out ·<br/>started · price changed twice
  Requested --> Confirmed: guarded UPDATE + INSERT<br/>matched one row
  Requested --> Confirmed: same Idempotency-Key<br/>(replay of the original)
  Confirmed --> Cancelled: owner cancels before start<br/>(seats released once)
  Confirmed --> Confirmed: cancel refused<br/>not owner · started
  Cancelled --> Cancelled: cancel again → 409
  Rejected --> [*]
  Cancelled --> [*]
```

## Error hierarchy

```mermaid Domain errors
classDiagram
  direction LR
  class DomainError {
    <<abstract>>
    +kind
    +code
  }
  class ConcurrencyConflictError {
    <<abstract>>
    kind = conflict
    retryable
  }
  DomainError <|-- InvalidValueError
  DomainError <|-- ConcurrencyConflictError
  ConcurrencyConflictError <|-- SeatReservationConflictError
  ConcurrencyConflictError <|-- BookingCancellationConflictError
  ConcurrencyConflictError <|-- EventConcurrentlyModifiedError
  DomainError <|-- InsufficientSeatsError
  DomainError <|-- EventAlreadyStartedError
  DomainError <|-- SeatsBelowSoldError
  DomainError <|-- EventCodeTakenError
  DomainError <|-- EventHasActiveBookingsError
  DomainError <|-- NotBookingOwnerError
  DomainError <|-- CancellationWindowClosedError
  DomainError <|-- BookingAlreadyCancelledError
  DomainError <|-- IdempotencyKeyReusedError
  DomainError <|-- InvalidCredentialsError
  DomainError <|-- EmailAlreadyRegisteredError
```

Conflicts are retried inside the use case by `retryOnConflict`. A conflict reaches the client
only after every attempt has lost a race, as a `409`. All other errors map to a status through
their `kind` (see [Error contract](/api/errors)).
