# Admin edits

Admin edits are read-modify-write: changing an event's capacity recomputes its availability
from the seats already sold. Bookings may land in the middle of an edit, so events carry a
`version` column and every write checks it (optimistic concurrency).

## An edit races a booking

```mermaid A lost race is retried, not overwritten
sequenceDiagram
  autonumber
  actor AD as Admin
  actor C as Customer
  participant API as UpdateEvent use case
  participant DB as PostgreSQL

  AD->>API: PATCH /events/:id {totalSeats: 120}
  API->>DB: read event (v7, total 100, available 40 → 60 sold)
  C->>DB: book 5 seats (guarded statement)
  Note right of DB: available 35, version → v8
  Note over API: Event.update(): available = 120 − 60 = 60
  API->>DB: UPDATE … WHERE id = :id AND version = 7
  DB-->>API: 0 rows (version is 8)
  Note over API: EventConcurrentlyModifiedError<br/>→ retryOnConflict
  API->>DB: re-read event (v8, 65 sold)
  Note over API: Event.update(): available = 120 − 65 = 55
  API->>DB: UPDATE … WHERE id = :id AND version = 8
  DB-->>API: 1 row (v9)
  API-->>AD: 200 OK (the customer's booking is preserved)
```

Without the version check, the admin's write would have restored the 5 seats the customer had
just bought, and the event would be oversold. With it, the edit is re-applied on top of the
latest state. After three lost races the admin gets `409 EVENT_MODIFIED_CONCURRENTLY`, which
is rare in practice.

## Delete cannot cascade away a fresh booking

```mermaid A booking that slips in forces a re-check
sequenceDiagram
  autonumber
  actor AD as Admin
  actor C as Customer
  participant API as DeleteEvent use case
  participant DB as PostgreSQL

  AD->>API: DELETE /events/:id
  API->>DB: read event (v3)
  API->>DB: any CONFIRMED bookings? → none
  C->>DB: book 2 seats
  Note right of DB: version → v4
  API->>DB: DELETE … WHERE id = :id AND version = 3
  DB-->>API: 0 rows
  Note over API: conflict → retry from a fresh read
  API->>DB: any CONFIRMED bookings? → yes
  API-->>AD: 409 EVENT_HAS_ACTIVE_BOOKINGS
```

## Adding seats never conflicts

Adding seats is a pure increment, so it needs no read-modify-write at all:

```sql
UPDATE events
   SET total_seats = total_seats + $n,
       available_seats = available_seats + $n,
       version = version + 1
 WHERE id = $id AND starts_at > $now;
```

It commutes with bookings and cancellations, so it can never lose a race.

## Write strategies at a glance

```mermaid Which concurrency strategy each write uses
flowchart LR
  subgraph Guarded[Single guarded statement]
    B[Book tickets]
    CA[Cancel booking]
  end
  subgraph Atomic[Atomic increment]
    AS[Add seats]
  end
  subgraph Optimistic[Version compare-and-swap + retry]
    U[Update event]
    D[Delete event]
  end
  Guarded -->|bump version| V((events.version))
  Atomic -->|bump version| V
  Optimistic -->|check, then bump| V
```

| Operation | Strategy | Why |
|---|---|---|
| Book, cancel | one guarded SQL statement | hot path, contention on popular events, no false conflicts |
| Add seats | atomic increment | commutative, so no conflict is possible |
| Update, delete | optimistic `version` check + `retryOnConflict` | rare, needs a domain recomputation between read and write |
| Create | unique index on `code` | the database arbitrates duplicate codes |
