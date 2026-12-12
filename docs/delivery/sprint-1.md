# Sprint 1 · Authentication

<span class="pill pill--done">Done</span><span class="pill pill--time">11 Dec · 22:22–23:44</span><span class="pill">17 commits</span><span class="pill">Milestone 1</span>

## Sprint goal

> Users can register and log in, every route is protected by default, and every error speaks
> one contract.

## Stories

| ID | Story | Priority |
|---|---|---|
| S1-1 | As a visitor, I want to register with my name, email and password, so that I can book tickets. | Must |
| S1-2 | As a user, I want to log in and receive a token, so that the app can act on my behalf. | Must |
| S1-3 | As the business, I want routes protected unless explicitly public, so that a forgotten decorator cannot expose data. | Must |
| S1-4 | As an admin, I want admin-only routes, so that customers cannot manage the catalogue. | Must |
| S1-5 | As a client developer, I want every error as a problem document with a stable code, so that I can branch on it. | Must |
| S1-6 | As a user, I want login to reveal nothing about which emails are registered. | Should |

## Acceptance criteria

- **Given** a new email, **when** I register, **then** I get `201` with my profile and the password hash is never returned.
- **Given** an email that is already registered, **when** I register, **then** I get `409 EMAIL_ALREADY_REGISTERED`.
- **Given** a body containing `role: "ADMIN"`, **when** I register, **then** I get `400` (unknown fields are rejected).
- **Given** valid credentials, **when** I log in, **then** I get `200` with an access token.
- **Given** a wrong password or an unknown email, **when** I log in, **then** both get the same `401 INVALID_CREDENTIALS`, after the same bcrypt cost.
- **Given** no token, **when** I call a protected route, **then** I get `401`. **Given** a user token on an admin route, **then** I get `403`.

## Delivered

<!-- commits:S1 -->

17 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `fab1d8b` | 11 Dec 22:22 | <span class="phase phase--red">test</span> | test(auth): registration hashes the password and creates a user |
| `5be0270` | 11 Dec 22:26 | <span class="phase phase--green">feat</span> | feat(auth): implement registration with bcrypt |
| `d7def38` | 11 Dec 22:29 | <span class="phase phase--refactor">refactor</span> | refactor(auth): extract the password hasher behind an interface |
| `f9fdddd` | 11 Dec 22:31 | <span class="phase phase--red">test</span> | test(auth): duplicate email is rejected |
| `ef7d9b7` | 11 Dec 22:35 | <span class="phase phase--green">feat</span> | feat(auth): enforce unique email |
| `116b592` | 11 Dec 22:38 | <span class="phase phase--refactor">perf</span> | perf: invoke lint tooling directly from git hooks |
| `a1c15b0` | 11 Dec 22:38 | <span class="phase phase--red">test</span> | test(auth): login returns a JWT for valid credentials |
| `4f91ad6` | 11 Dec 22:42 | <span class="phase phase--green">feat</span> | feat(auth): implement login and JWT issuance |
| `c9c7953` | 11 Dec 22:45 | <span class="phase phase--red">test</span> | test(auth): wrong password and unknown user are rejected |
| `50f8faa` | 11 Dec 22:47 | <span class="phase phase--red">test</span> | test(auth): jwt auth guard protects a sample route |
| `e83b870` | 11 Dec 22:51 | <span class="phase phase--green">feat</span> | feat(auth): add jwt auth guard and a current-user decorator |
| `bfe4b09` | 11 Dec 22:54 | <span class="phase phase--green">feat</span> | feat(auth): add role-based roles guard and @Roles decorator |
| `04967ec` | 11 Dec 22:59 | <span class="phase phase--green">feat</span> | feat(shared): map errors to rfc 9457 problem details |
| `167e233` | 11 Dec 23:06 | <span class="phase phase--red">test</span> | test(auth): register, login and me endpoints over http and postgres |
| `2366706` | 11 Dec 23:41 | <span class="phase phase--chore">chore</span> | chore(backend): add docker-free embedded postgres and faster test setup |
| `9216d32` | 11 Dec 23:42 | <span class="phase phase--green">feat</span> | feat(auth): expose register, login and me endpoints |
| `bdcc7c5` | 11 Dec 23:44 | <span class="phase phase--refactor">refactor</span> | refactor(auth): derive the timing decoy from the configured hasher |

<!-- /commits -->

```mermaid Red → green rhythm in this sprint
flowchart LR
  T1[test: registration] --> F1[feat: registration] --> R1[refactor: hasher port]
  R1 --> T2[test: duplicate email] --> F2[feat: unique email]
  F2 --> T3[test: login JWT] --> F3[feat: login]
  F3 --> T4[test: guard] --> F4[feat: guard + roles]
  F4 --> T5[test: HTTP + PostgreSQL] --> F5[feat: endpoints]
```

## Retrospective

| Went well | Changed |
|---|---|
| The RFC 9457 filter landed early, so every later feature got a consistent error contract for free. | Git hooks through `npx` took about 80 s per commit; they now call the Node binaries directly (`perf` commit). |
| The password hasher behind a port made unit tests instant (fake hasher). | Docker Desktop returned HTTP 500s and Prisma hit `P1001`; an embedded PostgreSQL 16 (`npm run db:embedded`) removed the Docker dependency. |
| | The timing decoy is now derived from the configured hasher, so it always costs the same as a real check. |
