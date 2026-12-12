# Hexagonal modules

Each feature (`auth`, `events`, `bookings`) is a hexagon: a framework-free core surrounded by
adapters. NestJS and Prisma are details at the edge, which is why the core is tested in
milliseconds with no database and no HTTP.

## Anatomy of a module

```mermaid Layers and the direction of dependencies
flowchart TB
  subgraph interface[interface: driving adapters]
    CT[Controllers · DTOs<br/>guards · decorators]
  end
  subgraph application[application]
    UC[Use cases<br/>BookTickets · CancelBooking · UpdateEvent …]
    PO[[Ports<br/>EventRepository · BookingRepository<br/>PasswordHasher · TokenService · Clock]]
  end
  subgraph domain[domain: no framework imports]
    EN[Entities and value objects<br/>Event · Booking · User<br/>TicketCount · Money · EventCode · Email]
    ER[Domain errors with a kind]
  end
  subgraph infrastructure[infrastructure: driven adapters]
    PR[Prisma repositories<br/>bcrypt hasher · JWT service]
  end
  subgraph testing[testing]
    IM[In-memory repositories<br/>fake hasher · fixed clock · builders]
  end
  CT --> UC
  UC --> EN
  UC --> PO
  PR -. implements .-> PO
  IM -. implements .-> PO
  EN --> ER
```

The rule is simple: **arrows point inward**. `domain` imports nothing from the outside world,
`application` depends only on `domain` and its own ports, and adapters implement those ports.

```
src/<feature>/
  domain/          entities, value objects, rules, domain errors
  application/     use cases + ports (interfaces) + read models (views)
  infrastructure/  Prisma repositories, bcrypt, JWT
  interface/       controllers, DTOs, guards, decorators
  testing/         in-memory adapters and builders for unit tests
  <feature>.module.ts   composition root
```

## Composition root

Use cases are plain classes with no Nest decorators. Each module's composition root wires
them to adapters with `useFactory`, so swapping an adapter never touches a use case:

```ts
{
  provide: BookTickets,
  inject: [EVENT_REPOSITORY, BOOKING_REPOSITORY, CLOCK],
  useFactory: (events, bookings, clock) => new BookTickets(events, bookings, clock),
}
```

## How the modules depend on each other

```mermaid Module dependencies
flowchart LR
  App[AppModule<br/>config · throttler · global guards] --> Auth
  App --> Events
  App --> Bookings
  App --> Health
  Bookings -->|EventRepository port<br/>event errors| Events
  Auth --> Shared
  Events --> Shared
  Bookings --> Shared
  Health --> Shared
  Shared[SharedModule<br/>Prisma · Clock · DomainError<br/>Money · ProblemDetails filter]
```

`bookings` reuses the `events` repository port (it needs an event's price, seats and start time)
but never its Prisma adapter directly. The global JWT and roles guards live in `auth` and apply
to every route; public routes opt out with `@Public()`.

## Ports and their adapters

| Port | Production adapter | Test adapter |
|---|---|---|
| `EventRepository` | `PrismaEventRepository` (optimistic `version` checks, trigram search) | `InMemoryEventRepository` |
| `BookingRepository` | `PrismaBookingRepository` (two single-statement CTEs) | `InMemoryBookingRepository` (with race-simulation hooks) |
| `UserRepository` | `PrismaUserRepository` | `InMemoryUserRepository` |
| `PasswordHasher` | `BcryptPasswordHasher` | `FakePasswordHasher` |
| `TokenService` | `JwtTokenService` | `FakeTokenIssuer` |
| `Clock` | system clock | `FixedClock` |

The two event repositories are held to the **same contract suite**
(`events/testing/event-search.contract.ts`), run once against memory and once against
PostgreSQL. That suite is how the fake is kept honest: it caught a real bug where Prisma's
`contains` did not escape `%` and `_`.

## Shared kernel

| Piece | Purpose |
|---|---|
| `DomainError` | Base class with a transport-agnostic `kind` and a stable `code` |
| `ConcurrencyConflictError` | A write lost a race; always retryable |
| `retryOnConflict(op, n)` | Re-runs a read-modify-write from a fresh read, up to `n` times |
| `Money` | Integer cents; `times()`, `equals()`; never a float |
| `Clock` | Injected time; every time-based rule takes `now` explicitly |
| `ProblemDetailsFilter` | Maps every error to RFC 9457 in one place |
| `Page` / `PageRequest` | Bounded pagination types |
