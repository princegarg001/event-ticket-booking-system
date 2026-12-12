# Sprint 6 · Frontend

<span class="pill pill--done">Done</span><span class="pill pill--time">12 Dec · 02:02–03:06</span><span class="pill">14 commits</span><span class="pill">Milestone 6</span>

## Sprint goal

> The whole journey (browse, search, register, book, review, cancel, administer) works in a
> browser, on a phone as well as a desktop.

## Stories

| ID | Story | Priority |
|---|---|---|
| S6-1 | As a visitor, I want to browse and filter upcoming events, with shareable search URLs. | Must |
| S6-2 | As a visitor, I want to register and sign in, and return to where I was. | Must |
| S6-3 | As a customer, I want the Book button disabled when an event is sold out or has started. | Must |
| S6-4 | As a customer, I want a booking dialog with a live total, safe to retry. | Must |
| S6-5 | As a customer, I want My Bookings with a Cancel button only where cancelling is allowed. | Must |
| S6-6 | As an admin, I want to create, edit and delete events and add seats from the UI. | Must |
| S6-7 | As a reviewer, I want one end-to-end test proving the journey on the real stack. | Must |

## Acceptance criteria

- **Given** a sold-out or started event, **then** its Book button is disabled with the reason shown.
- **Given** the booking dialog, **when** I change the count, **then** the total updates; counts are clamped to `1..available`.
- **Given** a failed booking, **when** I retry, **then** the same `Idempotency-Key` is sent.
- **Given** a `401` on any call, **then** I am signed out everywhere.
- **Given** a phone-width screen, **then** navigation fits, and filters fold behind a toggle.
- **Given** the full stack, **when** Playwright registers, books two tickets and cancels, **then** the seats are back on sale.

## Delivered

<!-- commits:S6 -->

14 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `95f8986` | 12 Dec 02:02 | <span class="phase phase--chore">chore</span> | chore(frontend): scaffold vite react ts app with tailwind |
| `54e9006` | 12 Dec 02:07 | <span class="phase phase--green">feat</span> | feat(frontend): api client with jwt interceptor and auth context |
| `bfd1ea7` | 12 Dec 02:08 | <span class="phase phase--red">test</span> | test(frontend): login form validates and submits |
| `123d07a` | 12 Dec 02:11 | <span class="phase phase--green">feat</span> | feat(frontend): login form with validation and server errors |
| `fc56db8` | 12 Dec 02:16 | <span class="phase phase--green">feat</span> | feat(frontend): register and login pages with routing and guards |
| `6c61a1f` | 12 Dec 02:21 | <span class="phase phase--green">feat</span> | feat(frontend): events dashboard with search and filter controls |
| `6cf5f0a` | 12 Dec 02:22 | <span class="phase phase--red">test</span> | test(frontend): book button disabled when sold out or started |
| `1bccd13` | 12 Dec 02:24 | <span class="phase phase--green">feat</span> | feat(frontend): book button reflects sold-out and started events |
| `9c9b32c` | 12 Dec 02:39 | <span class="phase phase--green">feat</span> | feat(frontend): booking dialog with ticket selection |
| `abb19dc` | 12 Dec 02:42 | <span class="phase phase--green">feat</span> | feat(frontend): my bookings page with a conditional cancel |
| `59f0d78` | 12 Dec 02:48 | <span class="phase phase--green">feat</span> | feat(frontend): admin ui to add, update, delete events and add seats |
| `20c3950` | 12 Dec 02:56 | <span class="phase phase--red">test</span> | test(e2e): register, login, book and cancel journey |
| `8b65178` | 12 Dec 03:06 | <span class="phase phase--fix">fix</span> | fix(frontend): responsive nav, collapsible mobile filters, red delete |
| `f522dbc` | 12 Dec 03:06 | <span class="phase phase--fix">fix</span> | fix(backend): seed demo events in venue local time |

<!-- /commits -->

![My bookings](../screenshots/03-my-bookings.png)

## Retrospective

| Went well | Changed |
|---|---|
| A contract test pins each client call to its API route, so frontend and backend cannot drift silently. | Reviewing real screenshots found an overflowing mobile nav, a full-screen filter panel on phones, and an under-emphasised Delete; all fixed. |
| Search state in the URL made pages shareable with no extra state library. | Seed times were stored as UTC wall-clock; demo events are now created in the venue's local time. |
| | A Vitest `beforeEach(() => mock.mockReset())` returned the mock, which Vitest then ran as a teardown; hooks now use block bodies. |
