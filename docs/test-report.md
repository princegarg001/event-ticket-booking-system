# Test report

Measured on 2026-12-12 against PostgreSQL 16. All suites green.

## Summary

| Suite | Files | Tests | Passing | Coverage |
|---|---|---|---|---|
| Backend — unit (domain, use cases, guards, error filter) | 22 | 115 | 115 | merged below |
| Backend — integration (HTTP + PostgreSQL) | 7 | 72 | 72 | merged below |
| **Backend total** | **29** | **187** | **187** | **96.96% statements · 81.68% branches · 98.02% functions · 97.92% lines** |
| Frontend — components, pages, API client | 16 | 64 | 64 | 93.10% statements · 87.53% branches · 76.15% functions · 93.10% lines |
| End to end — Playwright (browser → Vite → Nest → PostgreSQL) | 1 | 1 journey | 1 | — |

Coverage thresholds are enforced in CI just below these levels
(backend 95 / 80 / 95 / 95, frontend 90 / 85 / 75 / 90 — statements / branches / functions / lines).

## What the suites prove

**Domain and use cases (unit, in-memory adapters, fixed clock)**
- Ticket counts must be whole numbers ≥ 1; money is integer cents.
- Over-capacity and started-event bookings are refused **with seats unchanged**; selling exactly
  the remaining seats leaves the event sold out; the exact start instant counts as started.
- Bookings store user, event, tickets, the frozen unit price, total and status; a later price
  change never alters an existing total; a price change between quote and reservation re-quotes.
- Idempotent booking: replay, key reuse with a different request, per-user scoping, and a
  simulated simultaneous duplicate.
- Cancellation: owner-only, before start, once, seats returned; a simulated race between two
  cancellations returns the seats once.
- Admin edits: unique codes, capacity never below seats sold, retry after a lost race, give up
  after repeated races; deletion re-checks when a booking slips in.
- Search: one **contract suite** run against both the in-memory and the PostgreSQL adapters.

**HTTP + PostgreSQL (integration)**
- Auth: registration never exposes the hash, duplicate email → 409, self-assigned `ADMIN` is
  rejected, login/me/401 behaviour.
- Admin-only routes return 401/403 appropriately; validation returns 400 problem documents.
- **25 simultaneous requests for 10 seats → exactly 10 bookings, 15 × `INSUFFICIENT_SEATS`,
  0 seats left, 10 tickets sold.**
- **6 simultaneous requests with one `Idempotency-Key` → one booking, identical responses.**
- **3 simultaneous cancellations → `200, 409, 409`, seats released once.**
- Health check, security headers, and problem documents for unknown routes.

**Frontend**
- Login/register validation and server errors; Book button disabled when sold out or started;
  booking dialog (live total, clamped count, same idempotency key on retry); My Bookings with a
  conditional Cancel; admin flows (minimal PATCH, add seats, delete refusal); route guards;
  session restore/expiry; a contract test pinning each client call to its API route.

**End to end**
- A new visitor registers, searches, books two tickets, sees them in My Bookings, cancels, and
  the seats are verified back on sale through the API.

## How to regenerate

```bash
# Backend (needs PostgreSQL; see README)
cd backend && npm run test:cov          # writes backend/coverage/ (lcov-report/index.html)

# Frontend
cd frontend && npm run test:cov         # writes frontend/coverage/

# End to end (needs a seeded database; starts both servers)
cd frontend && npm run test:e2e
```

## Raw output (backend, coverage summary)

```
Test Suites: 29 passed, 29 total
Tests:       187 passed, 187 total
Statements   : 96.96% ( 1117/1152 )
Branches     : 81.68% ( 330/404 )
Functions    : 98.02% ( 298/304 )
Lines        : 97.92% ( 1036/1058 )
```

## Raw output (frontend, coverage summary)

```
Tests  64 passed (64)
Statements   : 93.1% ( 1675/1799 )
Branches     : 87.53% ( 295/337 )
Functions    : 76.15% ( 99/130 )
Lines        : 93.1% ( 1675/1799 )
```

## Raw output (end to end)

```
Running 1 test using 1 worker
  ok 1 [chromium] › e2e/booking-journey.spec.ts › a new visitor registers, books tickets, and cancels them (23.0s)
  1 passed
```
