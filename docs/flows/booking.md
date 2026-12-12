# Booking under concurrency

The one thing a ticketing system must never do is sell the same seat twice. This page shows how
a booking works, and what happens when two people reach for the last seat at the same moment.

## Why the obvious approach fails

```mermaid Read-check-write oversells (what the system does NOT do)
sequenceDiagram
  autonumber
  participant A as Alice
  participant B as Bob
  participant DB as Database
  A->>DB: SELECT available_seats → 1
  B->>DB: SELECT available_seats → 1
  Note over A,B: both checks pass in application code
  A->>DB: UPDATE available_seats = 0
  B->>DB: UPDATE available_seats = 0
  Note over DB: two bookings, one seat: oversold
```

## The guarded statement

The domain checks run first, so errors are precise. Then the write is **one SQL statement**
that repeats the rules atomically:

```sql
WITH reserved AS (
  UPDATE events
     SET available_seats = available_seats - $tickets,
         version         = version + 1
   WHERE id = $event
     AND available_seats >= $tickets   -- still enough seats
     AND starts_at > $now              -- still not started
     AND price_cents = $quotedPrice    -- still the price we quoted
  RETURNING id
)
INSERT INTO bookings (…)
SELECT … FROM reserved;               -- runs only if the UPDATE matched
```

PostgreSQL takes a row lock for the `UPDATE`. In `READ COMMITTED`, a waiting transaction
**re-evaluates the `WHERE` clause against the newest row version** once the lock is released.
The guard is therefore checked against the truth, not against what was read earlier.

## Two buyers, one seat

```mermaid The last seat: one wins, one gets a precise error
sequenceDiagram
  autonumber
  participant A as Alice
  participant B as Bob
  participant API as BookTickets use case
  participant DB as PostgreSQL

  par Alice and Bob press Book at the same moment
    A->>API: POST /bookings {tickets: 1}
  and
    B->>API: POST /bookings {tickets: 1}
  end

  API->>DB: read event (both see 1 seat)
  Note over API: Event.book() passes for both<br/>(domain rules on the snapshot)

  rect rgba(99, 102, 241, 0.10)
    API->>DB: Alice: guarded UPDATE + INSERT
    Note right of DB: row lock taken<br/>1 ≥ 1 ✓ → seats = 0<br/>booking inserted
    DB-->>API: 1 row
    API-->>A: 201 Created (seat is Alice's)
  end

  rect rgba(244, 63, 94, 0.08)
    API->>DB: Bob: guarded UPDATE + INSERT
    Note right of DB: waited for the lock,<br/>re-checks newest row: 0 ≥ 1 ✗<br/>nothing updated, nothing inserted
    DB-->>API: 0 rows
    Note over API: SeatReservationConflictError<br/>→ retryOnConflict re-reads
    API->>DB: read event again (0 seats)
    Note over API: Event.book() → InsufficientSeatsError
    API-->>B: 422 INSUFFICIENT_SEATS
  end
```

Bob gets an honest, specific answer, not a generic "please retry". Concurrent buyers only
conflict when seats really run out. While seats remain, every one of them succeeds.

## Decision path inside `BookTickets`

```mermaid What the use case does with each outcome
flowchart TD
  S([POST /bookings]) --> V{TicketCount.of<br/>whole number ≥ 1?}
  V -- no --> E400[400 INVALID_VALUE]
  V -- yes --> K{Idempotency-Key<br/>seen before?}
  K -- yes --> RP[Replay original booking<br/>see Idempotent retries]
  K -- no --> R[Read event]
  R -- missing --> E404[404 EVENT_NOT_FOUND]
  R --> D{Event.book<br/>domain rules}
  D -- started --> E422a[422 EVENT_ALREADY_STARTED]
  D -- not enough seats --> E422b[422 INSUFFICIENT_SEATS]
  D -- ok --> W[Guarded UPDATE + INSERT]
  W -- 1 row --> OK[201 Created<br/>price frozen]
  W -- 0 rows --> C{attempt < 5?}
  C -- yes --> R
  C -- no --> E409[409 SEAT_RESERVATION_CONFLICT]
  W -- unique violation<br/>on the key --> RP
```

If the admin changed the price between the read and the write, the `price_cents = $quoted`
guard misses. The retry reads the new price and books at it. The booking still stores the
exact unit price it was confirmed at, so a later price change never alters it.

## Proven by tests

| Test | Level | Asserts |
|---|---|---|
| 25 simultaneous requests for 10 seats | HTTP + PostgreSQL | exactly 10 × `201`, 15 × `INSUFFICIENT_SEATS`, 0 seats left, 10 tickets sold |
| Booking exactly the remaining seats | domain | succeeds, event becomes sold out |
| The exact start instant counts as started | domain, fixed clock | `EVENT_ALREADY_STARTED` |
| Price change between quote and reservation | use case, in-memory race hook | re-quotes and books at the new price |
| A later price change | use case | the existing total is unchanged |
