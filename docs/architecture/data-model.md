# Data model

Three tables. The schema is not only storage: it is the **last line of defence** for every rule
that protects money or seats.

```mermaid Entity relationships
erDiagram
  USERS ||--o{ BOOKINGS : makes
  EVENTS ||--o{ BOOKINGS : "is booked by"
  USERS {
    uuid id PK
    varchar email UK "254, lower-cased"
    varchar name "100"
    text password_hash "bcrypt"
    Role role "USER | ADMIN"
    timestamptz created_at
    timestamptz updated_at
  }
  EVENTS {
    uuid id PK
    varchar code UK "32, upper-cased"
    varchar name "200, trigram indexed"
    text description
    varchar venue "200, trigram indexed"
    varchar category "60"
    timestamptz starts_at
    int price_cents "CHECK >= 0"
    int total_seats "CHECK >= 0"
    int available_seats "CHECK 0..total_seats"
    int version "optimistic lock"
    timestamptz created_at
    timestamptz updated_at
  }
  BOOKINGS {
    uuid id PK
    uuid user_id FK
    uuid event_id FK
    int ticket_count "CHECK > 0"
    int unit_price_cents "frozen at purchase"
    int total_cents "CHECK = count x unit"
    BookingStatus status "CONFIRMED | CANCELLED"
    varchar idempotency_key "UK with user_id"
    timestamptz created_at
    timestamptz cancelled_at "set iff CANCELLED"
  }
```

## Constraints: defence in depth

| Rule | Domain check | Database guarantee |
|---|---|---|
| Unique event code | `EVENT_CODE_TAKEN` pre-check | unique index on `events.code`; `P2002` mapped to the same error |
| Never oversell | `Event.book` | `CHECK (available_seats BETWEEN 0 AND total_seats)` + guarded `UPDATE` |
| At least one ticket | `TicketCount` | `CHECK (ticket_count > 0)` |
| Price frozen, total correct | `Booking.place` | `CHECK (total_cents = ticket_count * unit_price_cents)` |
| No negative prices or capacity | `Money`, `Event` | `CHECK (price_cents >= 0)`, `CHECK (total_seats >= 0)` |
| A cancellation is timestamped, a confirmation is not | `Booking.cancel` | `CHECK ((status = 'CANCELLED') = (cancelled_at IS NOT NULL))` |
| One booking per retry key | idempotent replay | unique `(user_id, idempotency_key)` |

A buggy code path can therefore fail, but it cannot store an oversold event or a wrong total.

## Indexes, chosen for the real queries

| Query | Index | Why |
|---|---|---|
| Upcoming events, ordered by start | `events(starts_at)` | range scan + order in one pass |
| Category filter + order | `events(category, starts_at)` | equality then range |
| Case-insensitive substring search on name or venue | `pg_trgm` GIN on `name`, `venue` | makes `ILIKE '%q%'` index-backed |
| My bookings, newest first | `bookings(user_id, created_at DESC)` | matches the sort exactly |
| Does an event have active bookings? | `bookings(event_id, status)` | delete guard |
| Idempotent replay lookup | unique `bookings(user_id, idempotency_key)` | lookup and race arbiter |

Search input is LIKE-escaped (`%`, `_`, `\`) before it reaches SQL.

## Migrations

| Migration | Content |
|---|---|
| `20261211164008_init` | tables, enums, `pg_trgm`, CHECK constraints, all indexes |
| `20261211182330_event_version` | `events.version` for optimistic concurrency |
| `20261212170000_enable_row_level_security` | RLS on every table, so a hosted REST layer (Supabase) cannot read them |

`prisma migrate deploy` runs in CI, in the integration-test global setup (only when a migration
is pending), and on container start in production.

## Consistent reads

Paginated lists read the page and the total count in one `REPEATABLE READ` transaction, so
"showing 11–20 of 42" never disagrees with the rows on screen, even while others are booking.
