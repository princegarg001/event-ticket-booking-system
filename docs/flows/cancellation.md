# Cancellation

Cancelling is booking in reverse, with the same discipline: one guarded statement flips the
booking and returns its seats, and only the row that actually flipped gives seats back.

```sql
WITH cancelled AS (
  UPDATE bookings
     SET status = 'CANCELLED', cancelled_at = $now
    FROM events
   WHERE bookings.id = $booking
     AND bookings.status = 'CONFIRMED'       -- not already cancelled
     AND events.id = bookings.event_id
     AND events.starts_at > $now             -- event not started
  RETURNING bookings.event_id, bookings.ticket_count
)
UPDATE events
   SET available_seats = available_seats + cancelled.ticket_count,
       version = version + 1
  FROM cancelled
 WHERE events.id = cancelled.event_id;
```

## Three cancels of the same booking at once

```mermaid Seats come back exactly once
sequenceDiagram
  autonumber
  participant O as Owner (3 tabs)
  participant API as CancelBooking use case
  participant DB as PostgreSQL

  par three clicks
    O->>API: POST /bookings/:id/cancel
  and
    O->>API: POST /bookings/:id/cancel
  and
    O->>API: POST /bookings/:id/cancel
  end
  API->>DB: read booking (CONFIRMED) + event
  Note over API: Booking.cancel() passes for all three<br/>(owner ✓, before start ✓, confirmed ✓)

  rect rgba(99, 102, 241, 0.10)
    API->>DB: call 1: guarded flip + release
    Note right of DB: CONFIRMED → CANCELLED<br/>seats += n
    DB-->>API: 1 row
    API-->>O: 200 OK
  end
  rect rgba(244, 63, 94, 0.08)
    API->>DB: calls 2 and 3: guarded flip + release
    Note right of DB: waited on the row lock,<br/>status is now CANCELLED → no match
    DB-->>API: 0 rows
    Note over API: BookingCancellationConflictError → retry<br/>re-read: already cancelled
    API-->>O: 409 BOOKING_ALREADY_CANCELLED (×2)
  end
```

## Rules and their errors

```mermaid Who can cancel, and when
flowchart LR
  S([POST /bookings/:id/cancel]) --> F{booking exists?}
  F -- no --> N[404 BOOKING_NOT_FOUND]
  F -- yes --> O{caller owns it?}
  O -- no --> X[403 NOT_BOOKING_OWNER]
  O -- yes --> C{still confirmed?}
  C -- no --> A[409 BOOKING_ALREADY_CANCELLED]
  C -- yes --> T{event started?}
  T -- yes --> W[422 CANCELLATION_WINDOW_CLOSED]
  T -- no --> G[guarded flip + seat release]
  G --> OK[200 OK · seats returned]
```

Ownership is checked first on purpose: a stranger learns nothing about a booking's state.

The integration test fires three simultaneous cancellations and asserts the responses
`200, 409, 409`, with the event's available seats back to where they were before the booking.

## My bookings

`GET /bookings/me?status=&limit=&offset=` lists the caller's bookings newest first, each with a
summary of its event. Page and total are read in one `REPEATABLE READ` snapshot, served by the
`(user_id, created_at DESC)` index. The web app shows **Cancel** only while a booking is
confirmed and its event has not started.
