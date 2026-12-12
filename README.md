# Ticketly — Event Ticket Booking System

> A full-stack, test-driven event ticket booking platform built for the Incubyte Software
> Craftsperson assessment.

| | |
|---|---|
| **Live app** | https://ticketly-web.onrender.com |
| **Live API** | https://ticketly-api-24qj.onrender.com ([OpenAPI docs](https://ticketly-api-24qj.onrender.com/api/docs)) |
| **Documentation** | https://princegarg001.github.io/event-ticket-booking-system/ |
| **Demo logins** | admin `admin@example.com` / `Admin123!` · customer `user@example.com` / `User1234!` |

> Hosted on free plans: the first request after a quiet period wakes the API, which can take
> up to a minute.

![Upcoming events](docs/screenshots/01-events.png)

---

## Highlights

- **Never oversells.** Seat reservation is one guarded SQL statement (conditional decrement +
  insert). Proven by an integration test firing 25 simultaneous requests at 10 seats: exactly
  10 succeed, 15 get `INSUFFICIENT_SEATS`, zero seats are left.
- **Retry-safe booking.** `Idempotency-Key` support end to end: the UI mints one key per booking
  attempt, so double clicks and network retries can never double-book.
- **Prices frozen at purchase,** in integer cents everywhere — no floating-point money.
- **Hexagonal architecture.** A pure domain layer, driven entirely by tests; NestJS and Prisma
  are details at the edge.
- **One error contract.** RFC 9457 problem documents with stable codes (e.g. `INSUFFICIENT_SEATS`),
  mapped to 400/401/403/404/409/422 in a single place.
- **Defence in depth.** Database `CHECK` constraints and unique indexes back every rule, so
  even a buggy code path cannot store negative seats or a wrong total.
- **Tested at every level:** 197 backend tests (unit + PostgreSQL integration), 89 frontend
  tests, and a Playwright journey across the real stack. Coverage gates in CI.

## Documentation

The full documentation is a **VitePress site** in [`docs/`](docs). It has Mermaid architecture views,
sequence diagrams for every concurrency-critical flow, the sprint plan, and decision records.

```bash
cd docs && npm install && npm run dev
```

| Start here | |
|---|---|
| [System overview](docs/architecture/overview.md) | containers, request pipeline, quality attributes |
| [Booking under concurrency](docs/flows/booking.md) | why the system cannot oversell, step by step |
| [Domain](docs/architecture/domain.md) · [Data model](docs/architecture/data-model.md) | aggregates, invariants, constraints, indexes |
| [API](docs/api/endpoints.md) · [Error contract](docs/api/errors.md) | endpoints and every error code |
| [Sprints](docs/delivery/sprints.md) | nine sprints with goals, stories, acceptance criteria and commits |
| [Decisions](docs/decisions/index.md) | ADRs and trade-offs |

## Features

- **Authentication:** register, login, JWT-protected routes (protected by default), role-based
  admin access, rate-limited credential endpoints.
- **Events:** create / update / delete (admin), add seats (admin), list upcoming events, search
  by name, venue, category, date range and price range — combined, paginated, shareable URLs.
- **Bookings:** book tickets with full rule enforcement, view my bookings, cancel.
- **Business rules:** unique event code; whole-number ticket count within availability; no
  booking once an event has started; booking price frozen at purchase; owner-only cancellation
  before the event starts; no double cancellation; capacity never below seats sold; events with
  confirmed bookings cannot be deleted.
- **Frontend:** responsive SPA; Book button disabled when sold out or started; booking dialog
  with live total; My Bookings with a conditional Cancel; admin console.

| | |
|---|---|
| ![Booking dialog](docs/screenshots/02-booking-dialog.png) | ![My bookings](docs/screenshots/03-my-bookings.png) |
| ![Admin console](docs/screenshots/04-admin.png) | ![Mobile](docs/screenshots/05-mobile.png) |

## Tech stack

| | |
|---|---|
| **Backend** | NestJS 11, TypeScript (strict), Prisma 6, PostgreSQL 16, JWT, bcrypt, class-validator, zod (config), Swagger, helmet, throttler |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS, TanStack Query 5, React Hook Form + Zod, React Router |
| **Testing** | Jest + Supertest against real PostgreSQL; Vitest + Testing Library; Playwright |
| **Tooling** | ESLint + Prettier, Husky + lint-staged + commitlint (Conventional Commits), GitHub Actions |

---

## Getting started

### Prerequisites

- Node.js 20+ and npm
- PostgreSQL 16 — via Docker (`docker compose`), or **no Docker at all** with the bundled
  embedded PostgreSQL (`npm run db:embedded`)

### 1. Configure

```bash
git clone https://github.com/princegarg001/event-ticket-booking-system.git
cd event-ticket-booking-system
npm install                       # git hooks (Husky, commitlint)
cp .env.example backend/.env      # then set JWT_SECRET to a long random string
cp frontend/.env.example frontend/.env
```

### 2. Start PostgreSQL (pick one)

```bash
# a) Docker — creates event_booking and event_booking_test
docker compose up -d
# If port 5432 is taken:  POSTGRES_PORT=5433 docker compose up -d   (and update backend/.env)

# b) No Docker — real PostgreSQL 16 binaries on port 5434, data kept in backend/.pgdata
cd backend && npm install && npm run db:embedded
# then point DATABASE_URL / DATABASE_URL_TEST in backend/.env at 127.0.0.1:5434
```

### 3. Backend

```bash
cd backend
npm install
npx prisma migrate deploy   # apply migrations
npm run seed                # demo data: admin@example.com / Admin123!, user@example.com / User1234!
npm run start:dev           # http://localhost:3000 — OpenAPI docs at /api/docs
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

### Environment variables (backend)

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection | — (required) |
| `DATABASE_URL_TEST` | database the integration suite uses (never your dev data) | falls back to `DATABASE_URL` |
| `JWT_SECRET` | token signing secret, ≥ 16 chars | — (required) |
| `JWT_EXPIRES_IN` | access-token lifetime, e.g. `15m`, `12h`, `1d` | `1d` |
| `BCRYPT_SALT_ROUNDS` | hashing cost | `12` |
| `CORS_ORIGIN` | comma-separated allowed origins | `http://localhost:5173` |
| `THROTTLE_TTL_MS` / `THROTTLE_LIMIT` | global rate limit window / budget | `60000` / `120` |
| `AUTH_THROTTLE_LIMIT` | login/register attempts per minute | `10` |

The app validates its configuration at boot and refuses to start when it is invalid.

---

## Running the tests

```bash
# Backend — needs PostgreSQL (uses DATABASE_URL_TEST)
cd backend
npm test                    # unit + integration
npm run test:unit           # domain and use cases only (no database, parallel)
npm run test:cov            # with coverage and thresholds

# Frontend
cd frontend
npm test                    # Vitest (watch mode); `npm run test:cov` for coverage
npm run test:e2e            # Playwright: starts API + web app, needs a seeded database
```

## Test report

Full numbers and how to regenerate them: **[docs/quality/test-report.md](docs/quality/test-report.md)**.

| Suite | Tests | Coverage (lines) |
|---|---|---|
| Backend — unit (domain, use cases, guards, filters) | 122 | merged with integration below |
| Backend — integration (HTTP + PostgreSQL) | 75 | **97.9%** lines, 97% statements |
| Frontend — components, pages, client | 89 | **97.1%** lines |
| End to end — Playwright (full stack) | 1 journey | — |

---

## Architecture

```
backend/src/
  auth/ events/ bookings/          one hexagonal module per feature:
    domain/                        entities, value objects, rules, errors — no framework
    application/                   use cases, ports, read models
    infrastructure/                Prisma repositories, bcrypt, JWT adapters
    interface/                     controllers, DTOs, guards
    testing/                       in-memory adapters for fast unit tests
  shared/                          Money, Clock, DomainError, error contract, Prisma
frontend/src/
  features/ (auth, events, bookings, admin)   pages/   components/ui/   lib/api/
```

Dependencies point inward: `interface → application → domain`; `infrastructure` implements the
ports the inner layers declare. See [Hexagonal modules](docs/architecture/modules.md) and the
[flows](docs/flows/booking.md) for the concurrency design.

## Deployment

- **Database on Supabase:** create a project, copy **Connect → Session pooler**, and append
  `?sslmode=require&connection_limit=5`. The API applies the migrations on start, including
  row-level security on every table.
- **API and web app on Render:** `render.yaml` is a Blueprint for the Dockerized API (generated
  `JWT_SECRET`, `/health` check) and the web app as a static site (SPA rewrites, security
  headers, immutable assets). In Render: **New → Blueprint →** this repository. When asked, set
  `DATABASE_URL` (the Supabase URL), `CORS_ORIGIN` (the web app's URL) and `VITE_API_URL` (the
  API's URL). Then load demo data once from your machine:
  `DATABASE_URL="<Supabase URL>" npm run seed` in `backend/`.
- **Docs:** the VitePress site deploys to GitHub Pages on every push to `main`
  (`.github/workflows/docs.yml`).
- **Alternative frontend host:** `frontend/vercel.json` gives the same setup on Vercel.

Details: [docs/operations/deployment.md](docs/operations/deployment.md).

---

## My AI Usage

**Tools used:** Claude Code (Anthropic, Claude Opus), working in my repository from the terminal.

**How I used it:**

- I gave Claude Code the convention shell (this repo's `COMMIT_PLAN.md`, CI workflow, commit
  template and conventions) and asked it to build the system to that plan, at a high level of
  system-design quality. It implemented the backend, frontend, tests, CI and docs, committing in
  small test-first steps; I reviewed the direction and the results.
- Every commit that AI helped with carries a `Co-authored-by: Claude <claude@anthropic.invalid>`
  trailer, as the commit template requires. The address is deliberately one no GitHub account can
  own, so the disclosure never credits an unrelated person.
- The concurrency design (single guarded statements for booking and cancellation, optimistic
  versioning for admin edits, idempotency keys) and the error contract were chosen during this
  work and are recorded as [ADRs](docs/decisions/index.md).

**Where the AI was wrong, and how it was caught:** the tests and tooling did the catching —
which is the point of working test-first with an AI:

- The PostgreSQL run of the repository contract suite showed that search for `%` matched every
  event: Prisma's `contains` does not escape LIKE wildcards. Fixed by escaping.
- A Jest invocation ran integration files in parallel and they truncated each other's data;
  the fix made single-worker execution the default.
- A Vitest `beforeEach(() => mock.mockReset())` returned the mock, which Vitest then ran as a
  teardown — a confusing failure tracked down by isolating variables one at a time.
- CI initially set `NODE_ENV=production` for the e2e job, which would have skipped dev
  dependencies; caught on review before it ran.
- Reviewing screenshots of the running app exposed an overflowing mobile nav, a full-screen
  filter panel on phones, and seed times stored in UTC — all fixed.

**Reflection:**

My approach started with research, not code. Before building anything, I used AI to
deep-dive into how a project like this should be planned and executed, and then iterated
on that plan to make it as optimised as I could. From there, Claude became a thinking
partner at each step — I leaned on it to weigh decisions, and especially to talk through
the points where I felt a choice needed deeper discussion before I committed to it. I
reviewed everything it produced rather than taking it at face value, so the final
decisions and the understanding behind them stayed mine. My takeaway is a clear belief:
used deliberately, AI doesn't replace the engineer — it helps us build more scalable
solutions and genuinely sharpens the way we think.

The complete AI chat history for this assessment is in the [`prompts/`](./prompts) folder, raw.
Only credentials and personal details are redacted; [`prompts/README.md`](prompts/README.md) lists
exactly what.

## License

[MIT](LICENSE)
