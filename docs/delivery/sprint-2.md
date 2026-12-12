# Sprint 2 · Events and admin CRUD

<span class="pill pill--done">Done</span><span class="pill pill--time">11–12 Dec · 23:45–00:20</span><span class="pill">11 commits</span><span class="pill">Milestone 2</span>

## Sprint goal

> Admins manage a catalogue of events with unique codes, and no edit can corrupt seat counts.

## Stories

| ID | Story | Priority |
|---|---|---|
| S2-1 | As an admin, I want to create an event with a unique code, venue, category, start time, price and capacity. | Must |
| S2-2 | As an admin, I want to change any field of an event without resending the rest. | Must |
| S2-3 | As an admin, I want to delete an event, but never one that people have booked. | Must |
| S2-4 | As a visitor, I want to see upcoming events only, in start order, a page at a time. | Must |
| S2-5 | As the business, I want capacity never to drop below the seats already sold. | Must |

## Acceptance criteria

- **Given** an event `JAZZ-1` exists, **when** an admin creates `jazz-1`, **then** `409 EVENT_CODE_TAKEN` (codes are case-insensitive).
- **Given** 60 seats sold, **when** an admin sets capacity to 50, **then** `422 SEATS_BELOW_SOLD`; **when** they set it to 120, **then** 60 seats are available.
- **Given** an event with a confirmed booking, **when** an admin deletes it, **then** `409 EVENT_HAS_ACTIVE_BOOKINGS`.
- **Given** past and future events, **when** anyone lists events, **then** only future ones appear, ordered by start time, with a bounded page size.
- **Given** a user token, **when** it calls `POST /events`, **then** `403`.

## Decisions taken

- **`PATCH` instead of `PUT`** for updates: admins change single fields, and a full replace would
  invite lost updates. See [ADR-010](/decisions/#adr-010-patch-for-partial-updates).
- **Optimistic `version` column** (second migration): an edit that loses a race with a booking is
  retried on fresh data instead of overwriting it. See [Admin edits](/flows/admin).

## Delivered

<!-- commits:S2 -->

11 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `417a28d` | 11 Dec 23:45 | <span class="phase phase--red">test</span> | test(events): event invariants and code, money value objects |
| `d24e6af` | 11 Dec 23:48 | <span class="phase phase--green">feat</span> | feat(events): add event aggregate with code and money value objects |
| `b775eff` | 11 Dec 23:49 | <span class="phase phase--red">test</span> | test(events): create rejects a duplicate code with a clear error |
| `18c4170` | 11 Dec 23:51 | <span class="phase phase--green">feat</span> | feat(events): create event use case and event repository port |
| `f32306d` | 11 Dec 23:52 | <span class="phase phase--red">test</span> | test(events): post /events is admin-only |
| `52bbd88` | 11 Dec 23:55 | <span class="phase phase--green">feat</span> | feat(events): events controller with the admin guard and prisma adapter |
| `ebc318d` | 11 Dec 23:57 | <span class="phase phase--red">test</span> | test(events): update keeps codes unique and never undercuts sold seats |
| `c570b66` | 12 Dec 00:05 | <span class="phase phase--green">feat</span> | feat(events): update event and patch /events/:id |
| `9b7206e` | 12 Dec 00:12 | <span class="phase phase--green">feat</span> | feat(events): delete removes an event without active bookings |
| `e85b73b` | 12 Dec 00:15 | <span class="phase phase--red">test</span> | test(events): get /events returns upcoming only |
| `432e4fb` | 12 Dec 00:20 | <span class="phase phase--green">feat</span> | feat(events): list upcoming events with bounded pagination |

<!-- /commits -->

## Retrospective

| Went well | Changed |
|---|---|
| Value objects (`EventCode`, `Money`) made invalid states unrepresentable early. | Delete became version-conditional after modelling the race where a booking lands between the check and the delete. |
| Pagination was bounded from the start (max 100). | |
