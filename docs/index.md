---
layout: home

hero:
  name: Ticketly
  text: Event ticket booking that never oversells
  tagline: A test-driven, hexagonal NestJS + React system. This site documents how it is built, why, and how it was delivered.
  image:
    src: /logo.svg
    alt: Ticketly
  actions:
    - theme: brand
      text: Architecture overview
      link: /architecture/overview
    - theme: alt
      text: Live demo
      link: https://ticketly-web.onrender.com
    - theme: alt
      text: The booking race, explained
      link: /flows/booking
    - theme: alt
      text: Sprints
      link: /delivery/sprints

features:
  - icon: 🔒
    title: One guarded statement
    details: Seat reservation is a single conditional UPDATE + INSERT. 25 simultaneous requests for 10 seats yield exactly 10 bookings.
    link: /flows/booking
    linkText: See the sequence
  - icon: 🔁
    title: Safe to retry
    details: An Idempotency-Key per booking attempt turns double clicks and network retries into one booking.
    link: /flows/idempotency
    linkText: How replay works
  - icon: 🧭
    title: Hexagonal by design
    details: A framework-free domain, use cases behind ports, Prisma and NestJS at the edge, in-memory adapters for millisecond tests.
    link: /architecture/modules
    linkText: Module anatomy
  - icon: 🧾
    title: One error contract
    details: RFC 9457 problem documents with stable codes, mapped from domain error kinds in exactly one place.
    link: /api/errors
    linkText: Error catalogue
  - icon: 🧪
    title: Tested at every level
    details: Domain units, a repository contract run against both adapters, HTTP + PostgreSQL integration, and a Playwright journey.
    link: /quality/testing
    linkText: Testing strategy
  - icon: 🗂️
    title: Delivered in sprints
    details: Nine time-boxed sprints with goals, stories, acceptance criteria and the commits that delivered them.
    link: /delivery/sprints
    linkText: Delivery plan
---

<div class="home-section">

## At a glance

<StatGrid :stats="[
  { value: 197, label: 'Backend tests', hint: '122 unit · 75 integration' },
  { value: 89, label: 'Frontend tests', hint: 'Vitest + Testing Library' },
  { value: 97.9, decimals: 1, suffix: '%', label: 'Backend line coverage', hint: 'gated at 95% in CI' },
  { value: 97.1, decimals: 1, suffix: '%', label: 'Frontend line coverage', hint: 'gated at 95% in CI' },
  { value: 0, label: 'Seats oversold', hint: '25 buyers racing for 10 seats' },
  { value: 9, label: 'Sprints', hint: 'Milestones 0–7 plus verification' },
]" />

```mermaid The system in one picture
flowchart LR
  U([Visitor or admin]) -->|HTTPS| SPA[React SPA<br/>Vite · TanStack Query]
  SPA -->|JSON + JWT<br/>Idempotency-Key| API[NestJS API<br/>hexagonal modules]
  API -->|one guarded SQL statement<br/>per seat change| DB[(PostgreSQL 16<br/>CHECKs · unique indexes · pg_trgm)]
  API -.->|RFC 9457 problem+json| SPA
```

</div>
