# Sprint 5 · Cancellation and hardening

<span class="pill pill--done">Done</span><span class="pill pill--time">12 Dec · 01:20–01:54</span><span class="pill">5 commits</span><span class="pill">Milestone 5 + hardening</span>

## Sprint goal

> Customers see and cancel their bookings safely, and the API is shaped for production:
> secured, rate-limited, observable and documented.

## Stories

| ID | Story | Priority |
|---|---|---|
| S5-1 | As a customer, I want to cancel my booking before the event starts and get the seats released. | Must |
| S5-2 | As a customer, I want to see my bookings, newest first, filterable by status. | Must |
| S5-3 | As the business, I want nobody else to cancel my booking, and no booking cancelled twice. | Must |
| S5-4 | As an operator, I want security headers, CORS, rate limits and a health check. | Must |
| S5-5 | As a client developer, I want OpenAPI docs. | Should |
| S5-6 | As a reviewer, I want demo data and a production container. | Should |

## Acceptance criteria

- **Given** someone else's booking, **when** I cancel it, **then** `403 NOT_BOOKING_OWNER`.
- **Given** a cancelled booking, **when** I cancel it again, **then** `409 BOOKING_ALREADY_CANCELLED`.
- **Given** an event that has started, **when** I cancel, **then** `422 CANCELLATION_WINDOW_CLOSED`.
- **Given** 3 simultaneous cancels of one booking, **then** `200, 409, 409`, and seats are released once.
- **Given** 11 login attempts in a minute, **then** the 11th gets `429`.
- **Given** the database is down, **when** `/health` is called, **then** `503`.

## Delivered

<!-- commits:S5 -->

5 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `322b451` | 12 Dec 01:20 | <span class="phase phase--red">test</span> | test(cancel): owner-only, before start, once, and seats come back |
| `223e3b9` | 12 Dec 01:27 | <span class="phase phase--green">feat</span> | feat(booking): cancel a booking and return its seats |
| `476b152` | 12 Dec 01:34 | <span class="phase phase--green">feat</span> | feat(booking): get /bookings/me returns the caller's bookings |
| `49e3189` | 12 Dec 01:48 | <span class="phase phase--green">feat</span> | feat(backend): security headers, cors, rate limits, health and openapi |
| `362008e` | 12 Dec 01:54 | <span class="phase phase--chore">chore</span> | chore(backend): idempotent seed data and a production dockerfile |

<!-- /commits -->

## Retrospective

| Went well | Changed |
|---|---|
| Cancellation reused the booking pattern (one guarded statement), so the design needed no new ideas. | Integration suites sign up many users from one address, so they raise the rate-limit budget through configuration instead of switching the limiter off; a dedicated test still proves the limit. |
| Seed data is idempotent, so `npm run seed` is safe to re-run. | |
