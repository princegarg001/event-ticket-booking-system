# Sprint 4 · Booking

<span class="pill pill--done">Done</span><span class="pill pill--time">12 Dec · 00:37–01:18</span><span class="pill">10 commits</span><span class="pill">Milestone 4 · the showcase</span>

## Sprint goal

> Customers book tickets at a frozen price, and the system **never oversells**, even under
> simultaneous requests and network retries.

## Stories

| ID | Story | Priority |
|---|---|---|
| S4-1 | As a customer, I want to book a whole number of tickets for an upcoming event. | Must |
| S4-2 | As a customer, I want the price I saw to be the price I pay, even if it changes later. | Must |
| S4-3 | As the business, I want it to be impossible to sell more seats than exist, whatever the load. | Must |
| S4-4 | As a customer on a bad connection, I want retrying a booking never to book twice. | Must |
| S4-5 | As an admin, I want to add seats to an upcoming event. | Should |

## Acceptance criteria

- **Given** 0, −1 or 1.5 tickets, **then** `400 INVALID_VALUE`, and seats are unchanged.
- **Given** 3 seats left, **when** I ask for 4, **then** `422 INSUFFICIENT_SEATS`, and seats are unchanged; **when** I ask for 3, **then** `201` and the event is sold out.
- **Given** an event starting now, **when** I book, **then** `422 EVENT_ALREADY_STARTED`.
- **Given** a booking at ₹45.00 each, **when** the price changes to ₹60.00, **then** my booking total is unchanged.
- **Given** 10 seats and 25 simultaneous requests, **then** exactly 10 succeed, 15 get `INSUFFICIENT_SEATS`, and 0 seats remain.
- **Given** the same `Idempotency-Key` sent 6 times at once, **then** one booking exists and all 6 responses are identical.

## Design

The sprint's central decision is that seat reservation is **one guarded SQL statement**, not a
transaction around read-check-write. The full reasoning is in
[Booking under concurrency](/flows/booking) and [Idempotent retries](/flows/idempotency).

```mermaid Test-first path through the riskiest rule
flowchart LR
  A[test: count + availability rules] --> B[feat: TicketCount + Event.book]
  B --> C[test: record + frozen price] --> D[feat: use case + reservation port]
  D --> E[test: 25 parallel requests, 10 seats] --> F[feat: guarded UPDATE + INSERT]
  F --> G[test: idempotency key] --> H[feat: Idempotency-Key header]
```

## Delivered

<!-- commits:S4 -->

10 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `3e09201` | 12 Dec 00:37 | <span class="phase phase--red">test</span> | test(booking): ticket count and seat availability rules |
| `c90278f` | 12 Dec 00:41 | <span class="phase phase--green">feat</span> | feat(booking): ticket count value object and event.book seat guard |
| `545f892` | 12 Dec 00:45 | <span class="phase phase--red">test</span> | test(booking): booking records user, tickets, frozen total and status |
| `2661c75` | 12 Dec 00:50 | <span class="phase phase--green">feat</span> | feat(booking): book tickets use case with atomic seat reservation port |
| `a0c3c7c` | 12 Dec 00:52 | <span class="phase phase--red">test</span> | test(booking): concurrent bookings never oversell the last seats |
| `ffafc07` | 12 Dec 00:57 | <span class="phase phase--green">feat</span> | feat(booking): guard seats with a single conditional update and insert |
| `06fe842` | 12 Dec 01:04 | <span class="phase phase--fix">fix</span> | fix(backend): never run integration files in parallel |
| `c641954` | 12 Dec 01:06 | <span class="phase phase--red">test</span> | test(booking): retried requests with an idempotency key book once |
| `0df0b80` | 12 Dec 01:12 | <span class="phase phase--green">feat</span> | feat(booking): idempotent booking via the idempotency-key header |
| `ac145c2` | 12 Dec 01:18 | <span class="phase phase--green">feat</span> | feat(events): add seats to an upcoming event, admin-only |

<!-- /commits -->

## Retrospective

| Went well | Changed |
|---|---|
| The 25-buyer concurrency test was committed before the SQL that satisfies it (red, then green), so the guarded statement was written against a real race from the start. | Integration files ran in parallel and truncated each other's tables; integration now always runs one file at a time. |
| Price-change-mid-booking was modelled with an in-memory race hook, so the retry-and-requote path has a deterministic unit test. | |
