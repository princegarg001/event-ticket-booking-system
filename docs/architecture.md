# Architecture and design decisions

This document explains how the system is built and, more importantly, **why** — especially the
parts that keep it correct under concurrent load.

## 1. Shape of the system

```
 Browser (React SPA)                       API (NestJS)                          PostgreSQL 16
 ───────────────────        HTTPS/JSON     ─────────────────────────────          ─────────────
 TanStack Query cache  ───────────────▶    Global guards: Throttler → JWT → Roles
 Idempotency-Key per                       ValidationPipe (whitelist, reject unknown)
 booking attempt                           Controllers  ─▶  Use cases  ─▶  Ports
                       ◀───────────────    ProblemDetails filter (RFC 9457)    │
                      problem+json errors                                     ▼
                                                                  Prisma adapters ──▶ tables,
                                                                  (+ 2 raw SQL stmts)  CHECKs,
                                                                                      indexes
```

Each feature module (`auth`, `events`, `bookings`) is **hexagonal**:

```
src/<feature>/
  domain/          entities, value objects, rules, domain errors — no framework imports
  application/     use cases + ports (repository/hasher/token interfaces), read models
  infrastructure/  adapters: Prisma repositories, bcrypt, JWT
  interface/       controllers, DTOs, guards, decorators
  testing/         in-memory adapters + builders used by unit tests
  <feature>.module.ts   composition root: wires ports to adapters with factories
```

Dependencies point inward (`interface → application → domain`; `infrastructure` implements
`application` ports). Use cases are plain classes with no Nest decorators, which is why the
modules wire them with `useFactory`: the domain and application layers can be unit-tested in
milliseconds with in-memory adapters, and the framework is a detail at the edge.

Cross-cutting pieces live in `src/shared`: the `DomainError` hierarchy, `Money`, the injectable
`Clock`, pagination types, `retryOnConflict`, the Prisma service and the HTTP error contract.

## 2. Domain rules and where they are enforced

| Rule | Domain (precise error) | Database (last line of defence) |
|---|---|---|
| Event code is unique (case-insensitive) | `CreateEvent`/`UpdateEvent` pre-check → `EVENT_CODE_TAKEN` | unique index on `events.code`; `P2002` mapped to the same error |
| Ticket count is a whole number ≥ 1 | `TicketCount` value object | `CHECK (ticket_count > 0)` |
| Cannot book more than is available | `Event.book()` → `INSUFFICIENT_SEATS` | conditional `UPDATE … WHERE available_seats >= n` + `CHECK (available_seats BETWEEN 0 AND total_seats)` |
| Cannot book an event that has started | `Event.book()` → `EVENT_ALREADY_STARTED` | same conditional `UPDATE … AND starts_at > now` |
| Booking price is frozen at purchase | `Booking.place()` stores `unitPrice` and `total` | `CHECK (total_cents = ticket_count * unit_price_cents)`; the reservation only succeeds at the quoted price |
| Only the owner cancels, before start, once | `Booking.cancel()` → `NOT_BOOKING_OWNER` / `CANCELLATION_WINDOW_CLOSED` / `BOOKING_ALREADY_CANCELLED` | conditional `UPDATE … WHERE status = 'CONFIRMED' AND starts_at > now` |
| Capacity never drops below seats sold | `Event.update()` → `SEATS_BELOW_SOLD` | `CHECK` on available seats |
| An event with confirmed bookings cannot be deleted | `DeleteEvent` → `EVENT_HAS_ACTIVE_BOOKINGS` | version-conditional `DELETE` (see §3.3) |

Time is injected (`Clock`), and every time-dependent domain method takes `now` as an argument,
so rules such as "the exact start instant counts as started" are tested deterministically.

Money is integer minor units (`priceCents`) end to end — API, database and UI — so there is no
floating-point rounding anywhere. The UI converts only for display and input.

## 3. Concurrency: correctness under simultaneous requests

### 3.1 Booking — one guarded statement

The naive approach (read seats, check in code, write the new count) oversells under
concurrency: two requests both read "1 seat left" and both write. Instead, the domain check runs
first for good error messages, and the write is **a single SQL statement** whose guard repeats
the rules atomically:

```sql
WITH reserved AS (
  UPDATE events
     SET available_seats = available_seats - $tickets, version = version + 1
   WHERE id = $event
     AND available_seats >= $tickets     -- still enough seats
     AND starts_at > $now                -- still not started
     AND price_cents = $quotedPrice      -- still the price we quoted
  RETURNING id
)
INSERT INTO bookings (…) SELECT … FROM reserved;   -- runs only if the UPDATE matched
```

- PostgreSQL row locks serialise concurrent updates of the same event, and in READ COMMITTED
  the guard is **re-evaluated against the latest row version** after the lock is acquired, so
  the last seats cannot be sold twice.
- It is atomic without an interactive transaction: one round trip, no connection held across
  application code, no pool exhaustion under bursts.
- If the guard misses (0 rows), the use case re-reads the event and re-runs the domain rules:
  this yields the precise business error (sold out / started) or, if only the price changed,
  a retry at the new price. Concurrent buyers do not conflict with each other while seats
  remain, so there are no false "please retry" errors.
- The integration suite fires **25 simultaneous requests at 10 seats** and asserts exactly 10
  bookings, 15 × `INSUFFICIENT_SEATS`, zero seats left, and 10 tickets sold in total.

### 3.2 Cancellation — the same pattern in reverse

`UPDATE bookings SET status = 'CANCELLED' … WHERE status = 'CONFIRMED' AND <event not started>`,
then return the seats **only for the row that flipped**, in the same statement. Three
simultaneous cancellations of one booking return `200, 409, 409` and release the seats once.

### 3.3 Admin edits — optimistic concurrency

Admin edits are read-modify-write (e.g. changing capacity recomputes availability from seats
sold), so events carry a `version` column. `UPDATE … WHERE id = $id AND version = $read`
detects a lost race; every seat change (booking, cancellation, added seats) bumps the version.
`retryOnConflict` re-reads and re-applies the change (up to 3 attempts), so a booking that lands
mid-edit is never overwritten and the admin rarely sees a conflict. Deletion uses the same
version check, so a booking that slips in between "no active bookings?" and `DELETE` forces a
re-check instead of being silently cascaded away.

Adding seats is a pure increment (`total = total + n, available = available + n`), applied
atomically in SQL, so it never conflicts with bookings at all.

### 3.4 Idempotent booking

`POST /bookings` accepts an `Idempotency-Key` header. The frontend mints one key per booking
dialog and reuses it on retry, so a double click or a retry after a timeout cannot double-book.

- A replay returns the original `201` body with `Idempotent-Replayed: true` (Stripe semantics).
- Reusing a key for a different request is a `422 IDEMPOTENCY_KEY_REUSED`.
- Simultaneous duplicates race on the `(user_id, idempotency_key)` unique index; the loser's
  whole statement — seat decrement included — rolls back, and it answers with the winner's
  booking. Covered by six simultaneous identical requests yielding one booking.

## 4. HTTP contract

All errors are [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem documents
(`application/problem+json`) with a stable, machine-readable `code`:

```json
{ "type": "https://httpstatuses.io/422", "title": "Unprocessable Entity", "status": 422,
  "code": "INSUFFICIENT_SEATS", "detail": "Only 2 seats left; you asked for 3",
  "instance": "/bookings" }
```

Domain errors carry a transport-agnostic `kind`; one filter maps kinds to status codes:

| kind | status | examples |
|---|---|---|
| validation | 400 | `VALIDATION_FAILED` (with per-field `errors`), `INVALID_VALUE` |
| unauthorized | 401 | `INVALID_CREDENTIALS` |
| forbidden | 403 | `NOT_BOOKING_OWNER`, role checks |
| not_found | 404 | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND` |
| conflict | 409 | `EVENT_CODE_TAKEN`, `BOOKING_ALREADY_CANCELLED`, `EVENT_HAS_ACTIVE_BOOKINGS` |
| rule_violation | 422 | `INSUFFICIENT_SEATS`, `EVENT_ALREADY_STARTED`, `SEATS_BELOW_SOLD` |

Unexpected errors return a generic `500 INTERNAL_ERROR` and are logged server-side; stack
traces, SQL and driver messages never reach the client (tested).

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | public, strict rate limit |
| GET | `/auth/me` | authenticated |
| GET | `/events` (search + pagination), `/events/:id` | public |
| POST / PATCH / DELETE | `/events`, `/events/:id` | admin |
| POST | `/events/:id/seats` | admin |
| POST | `/bookings` (optional `Idempotency-Key`) | authenticated |
| GET | `/bookings/me?status=&limit=&offset=` | authenticated |
| POST | `/bookings/:id/cancel` | owner |
| GET | `/health` | public |

Interactive OpenAPI docs are served at `/api/docs`.

## 5. Data model

- `users(id uuid, email unique, name, password_hash, role)`
- `events(id uuid, code unique, name, description, venue, category, starts_at timestamptz,
  price_cents, total_seats, available_seats, version)`
- `bookings(id uuid, user_id, event_id, ticket_count, unit_price_cents, total_cents, status,
  idempotency_key, created_at, cancelled_at)`

Indexes are chosen for the actual queries:

| Query | Index |
|---|---|
| upcoming events ordered by start | `events(starts_at)` |
| category filter + order | `events(category, starts_at)` |
| case-insensitive substring search on name / venue | `pg_trgm` GIN indexes (`ILIKE '%q%'` is index-backed) |
| my bookings, newest first | `bookings(user_id, created_at DESC)` |
| active bookings of an event | `bookings(event_id, status)` |
| idempotent replay lookup | unique `bookings(user_id, idempotency_key)` |

Search escapes LIKE metacharacters: Prisma's `contains` does not, and the PostgreSQL run of the
repository contract suite caught a search for `%` matching every event.

## 6. Security

- Passwords: bcrypt (cost 12 by default; 72-byte input limit enforced). Login compares against a
  decoy hash for unknown emails, so response time does not reveal registered addresses, and all
  credential failures return one vague error.
- JWT access tokens carry only `sub` and `role`. Routes are **protected by default** (global
  guard); public routes opt out explicitly with `@Public()`. Admin routes use `@Roles('ADMIN')`.
  Registration can never set a role: unknown body fields are rejected outright.
- Rate limiting: a global budget plus a much tighter one on login/register.
- `helmet` security headers, CORS restricted to configured origins, `trust proxy` for correct
  client IPs behind a load balancer, validated configuration (the app refuses to boot when
  misconfigured, e.g. a short `JWT_SECRET`).

## 7. Testing strategy

| Layer | Tooling | What it proves |
|---|---|---|
| Domain + use cases | Jest, in-memory adapters, fixed clock | every business rule, including races (simulated with adapter hooks) |
| Repository contract | one suite run against **both** in-memory and PostgreSQL adapters | the fast fake behaves exactly like SQL |
| HTTP integration | Supertest + real PostgreSQL | auth, validation, status codes, error contract, true concurrency |
| Frontend units | Vitest + Testing Library | forms, booking dialog, pages, guards, API client |
| End to end | Playwright | register → search → book → cancel in a real browser on the real stack |

The history follows red → green → refactor: failing tests are committed before the code that
makes them pass.

## 8. Trade-offs and what I would do next

- **Offset pagination** is simple and fine at this scale; for very large catalogues, switch to
  keyset pagination on `(starts_at, id)`.
- **Tokens in `localStorage`** keep the SPA simple but are readable by injected script. Next
  step: short-lived access token plus a rotating refresh token in an `httpOnly`, `SameSite`
  cookie.
- **Role in the JWT** means a demoted admin keeps access until the token expires (1 day by
  default). Shorter lifetimes plus refresh tokens close that window.
- **Seat holds**: real ticketing reserves seats for a few minutes during payment. That would be a
  `seat_holds` table with expiry, using the same guarded-statement pattern.
- **Events after booking** (emails, analytics) should go through a transactional outbox so they
  are never lost or sent for a rolled-back booking.
- **Hot events**: row locking serialises buyers of one event, which is correct and fast for
  thousands of requests per second; beyond that, shard inventory into seat blocks or queue
  purchases.
