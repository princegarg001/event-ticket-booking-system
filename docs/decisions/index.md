# Architecture decision records

Each record states the context, the decision, its consequences, and the alternatives that were
rejected. All are **accepted** unless marked otherwise.

```mermaid Decisions by area
mindmap
  root((Ticketly))
    Structure
      ADR-001 Hexagonal modules
      ADR-011 Docker-free embedded PostgreSQL
      ADR-012 Supabase for production data
    Correctness
      ADR-002 One guarded statement per seat change
      ADR-003 Optimistic versions for admin edits
      ADR-004 Idempotency keys
      ADR-005 Integer cents
    Contract
      ADR-006 RFC 9457 problem details
      ADR-010 PATCH for partial updates
    Data
      ADR-007 Trigram search, offset pagination
      ADR-008 Database constraints as a second line
    Security
      ADR-009 Protected by default, JWT in localStorage
```

## ADR-001: Hexagonal modules

**Context.** The rules (seats, prices, cancellation windows) are the product. They must be
testable without a database or HTTP, and outlive framework choices.

**Decision.** Each feature module has `domain`, `application` (use cases and ports),
`infrastructure` and `interface` layers. Use cases are plain classes wired with `useFactory`.

**Consequences.** 122 unit tests run in about a second with in-memory adapters. Adapters must
honour the same contract, so a contract suite runs against both. There is a little more wiring
than "services calling Prisma".

**Rejected.** NestJS services calling Prisma directly: faster to start, but every rule test
would need a database.

## ADR-002: One guarded statement per seat change

**Context.** Read-check-write oversells under concurrency. Overselling is the worst failure a
ticketing system can have.

**Decision.** Booking and cancellation are each **one SQL statement**: a conditional `UPDATE`
whose `WHERE` repeats the rules, chained by CTE to the `INSERT` or the seat release. The domain
still checks first, for precise errors.

**Consequences.** It is correct under `READ COMMITTED`, takes one round trip, holds no
connection across application code, and produces no false conflicts while seats remain. Two
statements are raw SQL, so the guard is duplicated between domain and SQL (tests cover both).

**Rejected.** `SERIALIZABLE` transactions, which cause retry storms on hot events.
`SELECT … FOR UPDATE` inside an interactive transaction, which holds a connection and lock
across round trips. An application mutex, which breaks with more than one instance.

## ADR-003: Optimistic versions for admin edits

**Context.** Edits recompute availability from seats sold, which needs a read, domain logic,
then a write. Bookings can land in between.

**Decision.** `events.version`; writes are `WHERE version = $read`. Every seat change bumps it.
`retryOnConflict` re-reads and re-applies, up to 3 times.

**Consequences.** An edit never overwrites a concurrent booking. A delete re-checks for active
bookings if anything changed. Admins rarely see `409 EVENT_MODIFIED_CONCURRENTLY`.

**Rejected.** Last-write-wins, which silently corrupts seat counts.

## ADR-004: Idempotency keys for booking

**Context.** A lost response plus a retry would double-book.

**Decision.** Optional `Idempotency-Key` header; unique `(user_id, idempotency_key)` index;
replay returns the original `201` with `Idempotent-Replayed: true`; reuse for a different
request is `422`. The web app mints one key per booking dialog.

**Consequences.** Double clicks and retries are safe. Simultaneous duplicates are settled by
the index: the loser's whole statement, seat decrement included, rolls back.

**Rejected.** Client-side button disabling alone, which does nothing for network retries.

## ADR-005: Money as integer cents

**Decision.** `priceCents`, `unitPriceCents` and `totalCents` are integers everywhere: API,
database and UI. The UI converts only for display and input.

**Consequences.** There is no floating-point rounding, and totals satisfy a database `CHECK`
exactly.

## ADR-006: RFC 9457 problem details with stable codes

**Decision.** Domain errors carry a transport-agnostic `kind` and a `code`. One filter maps
kinds to statuses. Unexpected errors become a generic `500` and are never leaked.

**Consequences.** Clients branch on `code`, not on message text. The domain never imports HTTP.

## ADR-007: Trigram search and offset pagination

**Decision.** `pg_trgm` GIN indexes on `name` and `venue` make `ILIKE '%q%'` index-backed. Input
is LIKE-escaped. Lists use `limit` and `offset` (max 100), with page and count read from one
`REPEATABLE READ` snapshot.

**Consequences.** Search is simple and fast at this scale. **Next step** for very large
catalogues: keyset pagination on `(starts_at, id)`.

## ADR-008: Database constraints as a second line of defence

**Decision.** Every rule that protects seats or money is also a `CHECK` or unique index.

**Consequences.** A bug can fail a request but cannot store an invalid state.

## ADR-009: Protected by default; JWT in `localStorage`

**Decision.** A global JWT guard runs on every route, and public routes opt out with `@Public()`.
Access tokens carry `sub` and `role` and live in `localStorage`.

**Consequences.** A forgotten decorator fails closed. Trade-offs: an injected script could read
the token, and a demoted admin keeps access until expiry (1 day by default).

**Next step.** A short-lived access token plus a rotating refresh token in an `httpOnly`,
`SameSite` cookie.

## ADR-010: PATCH for partial updates

**Context.** The plan said `PUT /events/:id`. Admins change one or two fields at a time.

**Decision.** `PATCH /events/:id` with any subset of fields. The domain re-checks every invariant
on the merged result.

**Consequences.** Smaller requests, and no accidental reset of fields the client did not send.

## ADR-011: Docker-free embedded PostgreSQL for development

**Context.** Docker Desktop was unstable on the development machine, and port 5432 was taken by
another project.

**Decision.** `npm run db:embedded` starts real PostgreSQL 16 binaries on port 5434 with data in
`backend/.pgdata`. Docker Compose remains supported.

**Consequences.** Tests always run against real PostgreSQL, with no Docker needed. CI uses the
official `postgres:16-alpine` service.

## ADR-012: Supabase for the production database

**Context.** Render's free PostgreSQL is deleted after a fixed period. The demo needs a
database that survives the review period and can be inspected easily.

**Decision.** Host PostgreSQL on Supabase. The API keeps using Prisma over plain PostgreSQL;
no Supabase SDK, auth or REST features are used. It connects through the **Session pooler**
(IPv4, supports prepared statements and migrations) with `sslmode=require` and a small
`connection_limit`. A migration enables **row-level security on every table with no
policies**, closing Supabase's auto-generated REST API over the `public` schema.

**Consequences.** The data persists, with backups and a dashboard. A free project pauses after a
week of inactivity and is resumed from the dashboard. The code stays portable: any PostgreSQL
15+ with `pg_trgm` works, and CI and local development still use PostgreSQL 16.

**Rejected.** Render's free database (it expires). Supabase's direct connection (IPv6-only on the
free plan, unreachable from Render). The transaction pooler (it needs Prisma's `pgbouncer` mode,
with no benefit at this scale).

## Trade-offs and what comes next

| Area | Today | Next |
|---|---|---|
| Seat holds during payment | none (booking is instant) | a `seat_holds` table with expiry, using the same guarded-statement pattern |
| Side effects after booking | none | a transactional outbox, so emails are never sent for a rolled-back booking |
| Very hot events | row lock serialises buyers (fine to thousands/s) | shard inventory into seat blocks, or queue purchases |
| Sessions | JWT in `localStorage` | refresh-token rotation in `httpOnly` cookies |
| Large catalogues | offset pagination | keyset pagination |
