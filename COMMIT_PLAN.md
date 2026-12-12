# Commit-by-commit blueprint

The ordered commit sequence for the Event Ticket Booking System. Each line is one small commit.
`(red)` / `(green)` / `(refactor)` mark the TDD phase; a simple rule may collapse a red+green into
one `test+feat:` commit.

**Conventions**
- Conventional Commits prefixes: `test` `feat` `refactor` `fix` `chore` `docs` `ci` `perf` `style`.
- One logical change per commit; keep them small and frequent.
- Never push a red tip — the branch head you push should be green.

**AI attribution policy (important)**
- If a tool helped a commit, add an honest trailer after two blank lines, e.g.
  `Co-authored-by: Claude <claude@anthropic.invalid>`. Commits you wrote alone carry no trailer.
- Use an address no GitHub account can own (the reserved `.invalid` domain). GitHub credits any
  `<login>@users.noreply.github.com` address to that user, so `AI@users.noreply.github.com` would
  list the stranger whose login is `ai` as a contributor.
- NEVER add "Generated with Claude Code", any emoji/logo, or session links to a commit or PR.
- The commit author must be you (`git config user.name` / `user.email`), never a tool account.

---

## Milestone 0 — Repo and tooling
1. `chore: initialize repository with README, LICENSE and .gitignore`
2. `chore(backend): scaffold NestJS app with strict TypeScript`
3. `chore(backend): add ESLint, Prettier and editorconfig`
4. `chore: add Husky, lint-staged and commitlint for Conventional Commits`
5. `chore(backend): add docker-compose Postgres and .env.example`
6. `chore(backend): add Prisma with initial schema and first migration`
7. `ci: run typecheck, lint and tests on every push and PR`

## Milestone 1 — Authentication
1. `test(auth): registration hashes the password and creates a user` (red)
2. `feat(auth): implement registration with bcrypt` (green)
3. `refactor(auth): extract the password hasher behind an interface`
4. `test(auth): duplicate email is rejected` (red) -> `feat(auth): enforce unique email` (green)
5. `test(auth): login returns a JWT for valid credentials` (red)
6. `feat(auth): implement login and JWT issuance` (green)
7. `test(auth): wrong password and unknown user are rejected` (red/green)
8. `test(auth): JwtAuthGuard protects a sample route` (red)
9. `feat(auth): add JwtAuthGuard and a current-user decorator` (green)
10. `feat(auth): add role-based RolesGuard and @Roles decorator`
11. `refactor(auth): tidy module boundaries and DTO validation`

## Milestone 2 — Events domain and admin CRUD
1. `test(events): Event rejects a duplicate event code` (red, domain unit)
2. `feat(events): add Event entity and the unique-code rule` (green)
3. `refactor(events): introduce EventCode, Money and Seats value objects`
4. `test(events): create rejects a duplicate code with a clear error` (red)
5. `feat(events): CreateEvent use case and EventRepository port` (green)
6. `test(events): POST /events is admin-only` (red)
7. `feat(events): events controller with the admin guard` (green)
8. `feat(events): Prisma EventRepository adapter and migration`
9. `test(events): update rejects an already-used code` (red) -> `feat(events): UpdateEvent and PUT /events/:id` (green)
10. `test(events): delete removes an event (admin)` (red/green)
11. `test(events): GET /events returns upcoming only` (red) -> `feat(events): list upcoming events` (green)
12. `refactor(events): map domain errors in a global exception filter`

## Milestone 3 — Search
1. `test(events): search by name` (red) -> `feat(events): search by name` (green)
2. `test(events): search by venue and category` (red/green)
3. `test(events): search by date range` (red/green)
4. `test(events): search by price range` (red/green)
5. `test(events): combined filters and no-match return empty` (red/green)
6. `refactor(events): extract a typed EventSearchCriteria`

## Milestone 4 — Booking (the showcase)
1. `test(booking): reject zero, negative and non-integer tickets` (red)
2. `feat(booking): TicketCount value object` (green)
3. `test(booking): reject booking over available seats, seats unchanged` (red)
4. `feat(booking): Event.book decrements seats with a guard` (green)
5. `test(booking): booking exactly all seats succeeds, seats reach zero` (red/green)
6. `test(booking): a past event cannot be booked` (red)
7. `feat(booking): reject booking once the event has started` (green)
8. `test(booking): record stores user, event, tickets, frozen total and status` (red)
9. `feat(booking): BookTickets use case persists booking and seats in one transaction` (green)
10. `test(booking): a later price change does not alter an existing total` (red/green)
11. `test(booking): concurrent bookings never oversell the last seats` (red)
12. `feat(booking): guard seats with a transactional conditional update` (green)
13. `test(events): add-seats increases availability, admin-only` (red/green)
14. `refactor(booking): clarify naming and extract a booking factory`

## Milestone 5 — Cancellation and my bookings
1. `test(cancel): only the owner can cancel` (red) -> `feat` (green)
2. `test(cancel): cannot cancel after the event has started` (red/green)
3. `test(cancel): cancelling returns tickets to availability` (red/green)
4. `test(cancel): a booking cannot be cancelled twice` (red/green)
5. `feat(booking): GET /bookings/me returns the caller's bookings`
6. `refactor(booking): consolidate booking status transitions`

## Milestone 6 — Frontend
1. `chore(frontend): scaffold Vite React TS app with Tailwind`
2. `feat(frontend): API client with JWT interceptor and auth context`
3. `test(frontend): login form validates and submits` (red) -> `feat` (green)
4. `feat(frontend): register and login pages`
5. `feat(frontend): events dashboard of upcoming events`
6. `feat(frontend): search and filter controls`
7. `test(frontend): Book button disabled when sold out or started` (red) -> `feat` (green)
8. `feat(frontend): booking dialog with ticket selection`
9. `feat(frontend): My Bookings page with a conditional Cancel`
10. `feat(frontend): admin UI to add, update, delete events and add seats`
11. `test(e2e): register, login, book and cancel journey (Playwright)`
12. `refactor(frontend): extract shared UI, loading and empty states`

## Milestone 7 — Docs and ship
1. `test: add coverage thresholds and generate the test report`
2. `docs: write README with setup, run, screenshots and My AI Usage`
3. `chore: finalize prompts/ with raw AI sessions`
4. `docs: add architecture notes and design trade-offs`
5. `ci: upload the coverage artifact`
6. `chore: deploy API to Render and SPA to Vercel, add the live link`

---

_~70 small, honest commits — a history that reads like a disciplined TDD build. Treat it as a guide,
not a straitjacket: if a rule splits into two tests, that is two commits; if two are trivially linked,
one is fine._
