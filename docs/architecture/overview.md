# System overview

Ticketly is three deployable parts: a React single-page app, a NestJS API, and PostgreSQL. The
API owns every business rule. The database owns a second, independent copy of the rules that
matter most (constraints, unique indexes, guarded writes), so even a code bug cannot oversell.

## Context

```mermaid System context
flowchart TB
  subgraph People
    V([Visitor / customer])
    A([Admin])
  end
  subgraph Ticketly[Ticketly]
    SPA[Web app<br/>React SPA]
    API[Booking API<br/>NestJS]
    DB[(PostgreSQL 16)]
  end
  V -->|browse, book, cancel| SPA
  A -->|manage events and seats| SPA
  SPA -->|REST + JSON, Bearer JWT| API
  API -->|SQL via Prisma + 2 raw statements| DB
  Dev([Developer]) -.->|OpenAPI at /api/docs| API
  LB([Load balancer / uptime check]) -.->|GET /health| API
```

## Containers

| Container | Technology | Responsibility |
|---|---|---|
| Web app | React 18, Vite 6, Tailwind, TanStack Query 5, React Hook Form + Zod | UI, client validation, caching, one idempotency key per booking attempt |
| API | NestJS 11, TypeScript strict, Prisma 6, class-validator, zod config | Auth, rules, use cases, error contract, rate limits, OpenAPI |
| Database | PostgreSQL with `pg_trgm` (Supabase in production, 16 locally and in CI) | Source of truth; CHECK constraints, unique indexes, row locks, RLS against hosted REST access |

```mermaid Containers and what crosses each boundary
flowchart LR
  subgraph Browser
    direction TB
    UI[Pages + feature components] --> Q[TanStack Query cache]
    Q --> C[API client<br/>problem+json → ApiError<br/>401 → clear session]
  end
  subgraph Server[API process]
    direction TB
    G[Guards<br/>Throttler → JWT → Roles] --> P[ValidationPipe<br/>whitelist, reject unknown]
    P --> CT[Controllers]
    CT --> UC[Use cases]
    UC --> PO[Ports]
    PO --> AD[Prisma adapters]
    F[ProblemDetails filter]
  end
  C -->|HTTPS JSON| G
  AD --> DB[(PostgreSQL)]
  F -.->|application/problem+json| C
```

## Life of a request

Every request passes the same pipeline. Anything thrown anywhere is turned into one RFC 9457
problem document by a single filter.

```mermaid Request pipeline
flowchart LR
  R[HTTP request] --> H[helmet + CORS]
  H --> T{Throttler<br/>budget left?}
  T -- no --> E429[429 TOO_MANY_REQUESTS]
  T -- yes --> J{JWT guard<br/>@Public or valid token?}
  J -- no --> E401[401 UNAUTHORIZED]
  J -- yes --> RG{Roles guard<br/>role allowed?}
  RG -- no --> E403[403 FORBIDDEN]
  RG -- yes --> V{ValidationPipe<br/>DTO valid?}
  V -- no --> E400[400 VALIDATION_FAILED]
  V -- yes --> C[Controller → use case]
  C -- DomainError --> M[kind → status<br/>400/401/403/404/409/422]
  C -- ok --> OK[2xx JSON]
  C -- anything else --> E500[500 INTERNAL_ERROR<br/>logged, never leaked]
```

## Quality attributes and how they are met

| Attribute | Mechanism | Where |
|---|---|---|
| **Correctness under concurrency** | One guarded SQL statement per seat change; optimistic versioning for admin edits | [Booking](/flows/booking), [Admin edits](/flows/admin) |
| **Retry safety** | `Idempotency-Key` + unique `(user_id, idempotency_key)` index | [Idempotency](/flows/idempotency) |
| **Defence in depth** | CHECK constraints and unique indexes duplicate the domain rules | [Data model](/architecture/data-model) |
| **Testability** | Hexagonal modules, injected `Clock`, in-memory adapters, a shared contract suite | [Modules](/architecture/modules), [Testing](/quality/testing) |
| **Predictable errors** | Domain error kinds mapped to HTTP status in one filter | [Error contract](/api/errors) |
| **Security** | Protected-by-default routes, bcrypt, timing decoy, rate limits, helmet | [Security](/operations/security) |
| **Performance** | Index per query shape, trigram search, one round trip per booking | [Data model](/architecture/data-model) |
| **Operability** | Validated config, `/health`, OpenAPI, Docker image with migrations on start | [Deployment](/operations/deployment) |
