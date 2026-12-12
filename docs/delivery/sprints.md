# Sprint overview

The work was planned as **eight milestones** in `COMMIT_PLAN.md` and delivered
as nine short, time-boxed sprints. Sprints 0–7 map one-to-one onto the milestones. Sprint 8
verified everything under CI conditions and produced this site. Each sprint has a goal, user
stories with acceptance criteria, a definition of done, and the exact commits that delivered it.

::: info How to read the timings
Times are commit timestamps (local time, 11–12 Dec 2026). The sprints were short, AI-assisted
iterations, so they are measured in minutes, not weeks. The discipline is the same: a goal,
test-first stories, a green tip, and a retrospective.
:::

## Timeline

```mermaid Sprints 0–7, from commit timestamps
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  tickInterval 30minute
  section Platform
  S0 Foundations                 :done, s0, 2026-12-11 21:33, 2026-12-11 22:21
  section Backend
  S1 Authentication              :done, s1, 2026-12-11 22:22, 2026-12-11 23:44
  S2 Events and admin CRUD       :done, s2, 2026-12-11 23:45, 2026-12-12 00:20
  S3 Search                      :done, s3, 2026-12-12 00:23, 2026-12-12 00:35
  S4 Booking                     :crit, done, s4, 2026-12-12 00:37, 2026-12-12 01:18
  S5 Cancellation and hardening  :done, s5, 2026-12-12 01:20, 2026-12-12 01:54
  section Frontend
  S6 Frontend                    :done, s6, 2026-12-12 02:02, 2026-12-12 03:06
  section Ship
  S7 Quality and ship            :done, s7, 2026-12-12 03:29, 2026-12-12 03:53
```

Sprint 4 is marked critical: overselling protection is the riskiest part of the system, so it
received the most tests per commit. Sprint 8 (verification and docs) ran later the same day, from
14:41.

## Sprints at a glance

| Sprint | Goal | Commits | Outcome |
|---|---|---|---|
| [0 · Foundations](/delivery/sprint-0) | A repo where bad code and bad commits cannot land | 8 | strict TS, lint, hooks, commitlint, Prisma, CI |
| [1 · Authentication](/delivery/sprint-1) | Users can register and log in; routes are protected by default | 17 | JWT, roles, RFC 9457 errors, timing-safe login |
| [2 · Events and admin CRUD](/delivery/sprint-2) | Admins manage a catalogue with unique codes | 11 | event aggregate, PATCH, guarded delete, optimistic versions |
| [3 · Search](/delivery/sprint-3) | Visitors find events by any combination of filters | 2 | trigram-indexed search, contract suite on two adapters |
| [4 · Booking](/delivery/sprint-4) | Customers book tickets; the system never oversells | 10 | guarded statement, idempotency, add seats |
| [5 · Cancellation and hardening](/delivery/sprint-5) | Customers cancel safely; the API is production-shaped | 5 | single-statement cancel, my bookings, helmet, rate limits, health |
| [6 · Frontend](/delivery/sprint-6) | The whole journey works in a browser, on any screen | 14 | SPA, booking dialog, admin console, Playwright journey |
| [7 · Quality and ship](/delivery/sprint-7) | Evidence a reviewer can trust, and a deployable build | 9 | coverage gates, CI e2e, Render + Vercel config, docs |
| [8 · Verification and docs](/delivery/sprint-8) | Prove CI passes before the first push; document everything | see page | CI replay fixes, coverage gaps closed, this site |

## Velocity

```mermaid Commits per sprint (bars) and test-first commits (line)
xychart-beta
  x-axis ["S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7"]
  y-axis "commits" 0 --> 18
  bar [8, 17, 11, 2, 10, 5, 14, 9]
  line [0, 6, 5, 1, 4, 1, 3, 2]
```

```mermaid Burn-up: delivered commits (first line) against planned commit lines (second line)
xychart-beta
  x-axis ["S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7"]
  y-axis "commits" 0 --> 80
  line [8, 25, 36, 38, 48, 53, 67, 76]
  line [7, 18, 30, 36, 50, 56, 68, 74]
```

COMMIT_PLAN.md lists 74 planned commit lines; 76 commits were delivered through Sprint 7. The two curves track closely, and the plan was followed rather than replaced. Search (S3) needed
only two commits because the repository contract suite covered all five filters in one red/green
pair. Authentication (S1) ran over: it also absorbed the shared error contract and a Docker-free
database.

## Definition of Ready

A story enters a sprint when:

- it is written from the user's point of view, with its **business rule** named;
- its acceptance criteria are concrete enough to become a failing test;
- its error behaviour is agreed (status and stable `code`).

## Definition of Done

A story is done when:

- [x] a failing test was committed first (red), then the code that passes it (green);
- [x] the rule is enforced in the domain **and**, where it protects seats or money, by the database;
- [x] lint, typecheck, unit and integration suites are green, and coverage gates hold;
- [x] errors surface as RFC 9457 problem documents with a stable code;
- [x] the commit message is a Conventional Commit with an honest AI co-author trailer;
- [x] the branch tip is green.

## Ceremonies, scaled to the pace

```mermaid One sprint
flowchart LR
  P[Plan<br/>goal + stories<br/>from COMMIT_PLAN] --> R[Red<br/>failing test commit]
  R --> G[Green<br/>smallest passing change]
  G --> F[Refactor<br/>names, boundaries]
  F --> R
  F --> D[Review<br/>run the suites,<br/>inspect the app]
  D --> T[Retro<br/>what hurt, what changes]
  T --> P
```
