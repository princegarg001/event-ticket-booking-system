# Getting started

## Prerequisites

- Node.js 20+ and npm
- PostgreSQL 16, either through Docker or with the bundled embedded PostgreSQL (no Docker needed)

```mermaid Local setup at a glance
flowchart LR
  A[Clone + npm install] --> B{PostgreSQL}
  B -->|Docker| C[docker compose up -d<br/>port 5432]
  B -->|No Docker| D[npm run db:embedded<br/>port 5434]
  C --> E[prisma migrate deploy<br/>npm run seed]
  D --> E
  E --> F[API on :3000<br/>docs at /api/docs]
  E --> G[Web app on :5173]
```

## 1. Configure

```bash
git clone https://github.com/princegarg001/event-ticket-booking-system.git
cd event-ticket-booking-system
npm install                       # git hooks: Husky, lint-staged, commitlint
cp .env.example backend/.env      # then set JWT_SECRET to a long random string
cp frontend/.env.example frontend/.env
```

## 2. Start PostgreSQL

::: code-group

```bash [Docker]
docker compose up -d              # creates event_booking and event_booking_test
# Port 5432 taken?  POSTGRES_PORT=5433 docker compose up -d  (and update backend/.env)
```

```bash [No Docker]
cd backend && npm install
npm run db:embedded               # real PostgreSQL 16 binaries on 127.0.0.1:5434
# point DATABASE_URL / DATABASE_URL_TEST in backend/.env at port 5434
```

:::

## 3. Run the API

```bash
cd backend
npm install
npx prisma migrate deploy
npm run seed          # admin@example.com / Admin123!   user@example.com / User1234!
npm run start:dev     # http://localhost:3000, OpenAPI at /api/docs
```

## 4. Run the web app

```bash
cd frontend
npm install
npm run dev           # http://localhost:5173
```

## 5. Run the tests

```bash
cd backend  && npm test              # unit + integration (needs PostgreSQL)
cd backend  && npm run test:unit     # domain only, no database, parallel
cd frontend && npm run test:cov      # Vitest with coverage
cd frontend && npm run test:e2e      # Playwright, starts both servers
```

## 6. Run these docs

```bash
cd docs
npm install
npm run dev           # http://localhost:5173 (or the next free port)
npm run build         # static site in docs/.vitepress/dist
```

## Environment variables

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection | required |
| `DATABASE_URL_TEST` | database the integration suite uses (never your dev data) | falls back to `DATABASE_URL` |
| `JWT_SECRET` | token signing secret, at least 16 characters | required |
| `JWT_EXPIRES_IN` | access-token lifetime, e.g. `15m`, `12h`, `1d` | `1d` |
| `BCRYPT_SALT_ROUNDS` | hashing cost | `12` |
| `CORS_ORIGIN` | comma-separated allowed origins | `http://localhost:5173` |
| `THROTTLE_TTL_MS` / `THROTTLE_LIMIT` | global rate-limit window and budget | `60000` / `120` |
| `AUTH_THROTTLE_LIMIT` | login and register attempts per minute | `10` |

The API validates its configuration at boot with zod and refuses to start when it is invalid.
