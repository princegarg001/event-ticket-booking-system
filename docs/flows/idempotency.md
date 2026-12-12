# Idempotent retries

Networks fail in the worst place: after the server has booked, but before the browser hears
back. Without protection, the user retries and books twice. `POST /bookings` therefore accepts
an `Idempotency-Key` header, and the web app sends one key per booking attempt.

## A lost response, then a retry

```mermaid The retry returns the original booking
sequenceDiagram
  autonumber
  actor U as Customer
  participant W as Web app
  participant API as API
  participant DB as PostgreSQL

  U->>W: open booking dialog
  Note over W: mint key K once per dialog
  U->>W: Confirm (2 tickets)
  W->>API: POST /bookings · Idempotency-Key: K
  API->>DB: guarded UPDATE + INSERT (key K)
  DB-->>API: booked
  API--xW: 201 lost (timeout, Wi-Fi drop)
  W-->>U: "Something went wrong — Retry"
  U->>W: Retry
  W->>API: POST /bookings · Idempotency-Key: K (same)
  API->>DB: find booking by (user, K)
  DB-->>API: found
  API-->>W: 201 + Idempotent-Replayed: true (same body)
  W-->>U: Booked ✓ (exactly once)
```

## Two identical requests at the same instant

Both miss the lookup, because neither booking exists yet. Both run the guarded statement. The
unique index on `(user_id, idempotency_key)` lets exactly one `INSERT` succeed. The loser's
**whole statement rolls back, its seat decrement included**, and it answers with the winner's
booking.

```mermaid Simultaneous duplicates collapse into one booking
sequenceDiagram
  autonumber
  participant R1 as Request 1 (key K)
  participant R2 as Request 2 (key K)
  participant DB as PostgreSQL

  par
    R1->>DB: lookup (user, K) → none
  and
    R2->>DB: lookup (user, K) → none
  end
  R1->>DB: UPDATE seats −2 + INSERT (user, K)
  DB-->>R1: 1 row ✓
  R2->>DB: UPDATE seats −2 + INSERT (user, K)
  Note right of DB: unique violation on (user_id, idempotency_key)<br/>statement rolls back — seats restored
  DB-->>R2: error P2002
  Note over R2: DuplicateIdempotencyKeyError
  R2->>DB: lookup (user, K) → winner's booking
  R2-->>R2: replay winner (201, Idempotent-Replayed)
```

## Rules

| Situation | Response |
|---|---|
| First request with key `K` | `201`, booking created |
| Same user, same key, same event and ticket count | `201` with the original body and `Idempotent-Replayed: true` |
| Same user, same key, **different** request | `422 IDEMPOTENCY_KEY_REUSED` |
| Different user, same key | independent: keys are scoped per user |
| No key | normal booking (no replay protection) |

The integration suite fires **six simultaneous identical requests** with one key and asserts
one booking, identical response bodies, and seats taken once.
