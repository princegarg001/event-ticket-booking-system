# Testing strategy

Every business rule was specified by a failing test before it was implemented. The suites are
layered so that most feedback arrives in milliseconds, and only the questions that need real
infrastructure pay for it.

```mermaid The test pyramid
flowchart TB
  E2E["End to end · Playwright<br/>1 journey · real browser → Vite → Nest → PostgreSQL"]
  INT["HTTP + PostgreSQL integration · Jest + Supertest<br/>74 tests · real concurrency, real SQL, real error contract"]
  CON["Repository contract · one suite, two adapters<br/>in-memory and PostgreSQL must behave identically"]
  UNIT["Domain + use cases · Jest, in-memory adapters, fixed clock<br/>122 backend tests · milliseconds, no I/O"]
  FE["Frontend · Vitest + Testing Library<br/>89 tests · forms, dialogs, pages, guards, client"]
  E2E --- INT --- CON --- UNIT
  FE -.- INT
```

## What each layer proves

| Layer | Tooling | Proves |
|---|---|---|
| Domain and use cases | Jest, in-memory adapters, `FixedClock` | every rule; races simulated with adapter hooks (a price change mid-booking, a cancellation racing a cancellation) |
| Repository contract | `event-search.contract.ts`, run twice | the fast fake matches SQL exactly (it caught Prisma not escaping `%`/`_`) |
| HTTP integration | Supertest + PostgreSQL 16 | auth, guards, validation, status codes, problem documents, **true concurrency** |
| Frontend | Vitest, Testing Library, user-event | validation, disabled states, booking dialog, retries with the same key, guards, session expiry |
| End to end | Playwright | a new visitor registers, searches, books, sees the booking, cancels, and the seats return |

## Concurrency, tested for real

Simulated races prove the logic. The integration suite also proves the **SQL** under genuine
parallel load:

```mermaid What the concurrency tests fire, and what they assert
flowchart LR
  subgraph T1[Overselling]
    A1[25 parallel POST /bookings<br/>for 10 seats] --> R1[10 × 201 · 15 × 422<br/>0 seats left · 10 sold]
  end
  subgraph T2[Idempotency]
    A2[6 parallel POST /bookings<br/>same Idempotency-Key] --> R2[1 booking<br/>6 identical bodies]
  end
  subgraph T3[Cancellation]
    A3[3 parallel cancels<br/>of one booking] --> R3[200 · 409 · 409<br/>seats released once]
  end
```

## Red, green, refactor in the history

The commit history shows the cycle: a `test(...)` commit with failing tests, then the
`feat(...)` that makes them pass, then `refactor(...)` where it helped. The `main` branch tip is
always green. See [Ways of working](/delivery/workflow).

## Running the suites

```bash
cd backend  && npm run test:unit      # domain only, parallel, no database
cd backend  && npm test               # unit + integration (integration runs one file at a time)
cd backend  && npm run test:cov       # with coverage gates
cd frontend && npm run test:cov       # Vitest with coverage gates
cd frontend && npm run test:e2e       # Playwright; starts both servers; needs a seeded database
```

Integration files share one database, so Jest runs them **one at a time** (`maxWorkers: 1`).
The global setup applies pending migrations only when there are any. Each file truncates its
tables before each test.

## Coverage gates

| Suite | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| Backend (gate) | 95 | 80 | 95 | 95 |
| Frontend (gate) | 95 | 87 | 85 | 95 |

Gates sit just below the measured levels ([Test report](/quality/test-report)): a regression
fails CI, while normal churn does not.
