# Test report

Measured on 2026-12-12 by replaying each CI job: a fresh clone, Node 20, `npm ci`, and a brand-new
PostgreSQL 16 database. All suites pass.

<StatGrid :stats="[
  { value: 197, label: 'Backend tests', hint: '30 files · all passing' },
  { value: 89, label: 'Frontend tests', hint: '20 files · all passing' },
  { value: 97.9, decimals: 1, suffix: '%', label: 'Backend lines' },
  { value: 97.1, decimals: 1, suffix: '%', label: 'Frontend lines' },
]" />

## Summary

| Suite | Files | Tests | Passing | Coverage |
|---|---|---|---|---|
| Backend: unit (domain, use cases, guards, validators, error filter) | 23 | 122 | 122 | merged below |
| Backend: integration (HTTP + PostgreSQL) | 7 | 75 | 75 | merged below |
| **Backend total** | **30** | **197** | **197** | **96.99% statements · 81.86% branches · 98.06% functions · 97.94% lines** |
| Frontend: components, pages, API client | 20 | 89 | 89 | 97.10% statements · 89.47% branches · 87.12% functions · 97.10% lines |
| End to end: Playwright (browser → Vite → Nest → PostgreSQL) | 1 | 1 journey | 1 | — |

```mermaid Coverage against the CI gates (%)
xychart-beta
  x-axis ["Backend stmts", "Backend branches", "Backend funcs", "Backend lines", "Frontend stmts", "Frontend branches", "Frontend funcs", "Frontend lines"]
  y-axis "percent" 0 --> 100
  bar [96.99, 81.86, 98.06, 97.94, 97.1, 89.47, 87.12, 97.1]
  line [95, 80, 95, 95, 95, 87, 85, 95]
```

Bars are measured coverage; the line is the gate CI enforces (backend 95 / 80 / 95 / 95,
frontend 95 / 87 / 85 / 95 for statements / branches / functions / lines).

## What the suites prove

**Domain and use cases** (unit tests, in-memory adapters, fixed clock)
- Ticket counts must be whole numbers ≥ 1. Money is integer cents.
- Over-capacity and started-event bookings are refused **with seats unchanged**. Selling exactly
  the remaining seats leaves the event sold out. The exact start instant counts as started.
- Bookings store user, event, tickets, the frozen unit price, total and status. A later price
  change never alters an existing total. A price change between quote and reservation re-quotes.
- Idempotent booking: replay, key reuse with a different request, per-user scoping, and a
  simulated simultaneous duplicate.
- Cancellation: owner-only, before start, once, seats returned. A simulated race between two
  cancellations returns the seats once.
- Admin edits: unique codes, capacity never below seats sold, retry after a lost race, give up
  after repeated races. Deletion re-checks when a booking slips in.
- Search: one **contract suite** run against both the in-memory and the PostgreSQL adapters.

**HTTP + PostgreSQL** (integration tests)
- Auth: registration never exposes the hash, a duplicate email gets 409, a self-assigned `ADMIN`
  is rejected, plus login, `/auth/me` and 401 behaviour.
- Admin-only routes return 401/403 appropriately. Validation failures return 400 problem documents.
- **25 simultaneous requests for 10 seats → exactly 10 bookings, 15 × `INSUFFICIENT_SEATS`,
  0 seats left, 10 tickets sold.**
- **6 simultaneous requests with one `Idempotency-Key` → one booking, identical responses.**
- **3 simultaneous cancellations → `200, 409, 409`, seats released once.**
- Health check, security headers, problem documents for unknown routes, and row-level security on every table.

**Frontend**
- Login and register validation and server errors. Sign-in returns to the page that asked for
  it. Registration signs in and lands on events.
- The Book button is disabled when sold out or started. The booking dialog shows a live total,
  clamps the count, and reuses the same idempotency key on retry.
- Search filters report changes (free text only after typing pauses), clear together, and fold
  away on phones. Pagination stays in bounds.
- My Bookings with a conditional Cancel. Admin flows: minimal PATCH, add seats, delete refusal.
- Route guards, session restore and expiry. Queries never retry a 4xx.
- A contract test pins each client call to its API route.

**End to end**
- A new visitor registers, searches, books two tickets, sees them in My Bookings, and cancels.
  The test then confirms through the API that the seats are back on sale.

## How to regenerate

```bash
cd backend  && npm run test:cov      # backend/coverage/ (lcov-report/index.html)
cd frontend && npm run test:cov      # frontend/coverage/
cd frontend && npm run test:e2e      # needs a seeded database; starts both servers
```

## Raw output

::: details Backend: coverage summary
```
Test Suites: 30 passed, 30 total
Tests:       197 passed, 197 total
Statements   : 96.99% ( 1128/1163 )
Branches     : 81.86% ( 334/408 )
Functions    : 98.06% ( 304/310 )
Lines        : 97.94% ( 1047/1069 )
```
:::

::: details Frontend: coverage summary
```
Test Files  20 passed (20)
     Tests  89 passed (89)
Statements   : 97.1% ( 1747/1799 )
Branches     : 89.47% ( 323/361 )
Functions    : 87.12% ( 115/132 )
Lines        : 97.1% ( 1747/1799 )
```
:::

::: details End to end: Playwright journey (CI replay)
```
Running 1 test using 1 worker
  ok 1 [chromium] › e2e/booking-journey.spec.ts › a new visitor registers, books tickets, and cancels them (13.1s)
  1 passed
```
:::
