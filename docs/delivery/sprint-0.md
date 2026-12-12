# Sprint 0 · Foundations

<span class="pill pill--done">Done</span><span class="pill pill--time">11 Dec · 21:33–22:21</span><span class="pill">8 commits</span><span class="pill">Milestone 0</span>

## Sprint goal

> A repository where bad code and bad commits cannot land, with the database and pipeline in
> place before the first feature.

## Stories

| ID | Story | Priority |
|---|---|---|
| S0-1 | As a developer, I want strict TypeScript, ESLint and Prettier, so that whole classes of bugs never compile. | Must |
| S0-2 | As a reviewer, I want every commit to follow Conventional Commits, so that history reads as a changelog. | Must |
| S0-3 | As a developer, I want PostgreSQL and Prisma with a first migration, so that integration tests hit real SQL from day one. | Must |
| S0-4 | As a team, I want CI on every push and PR, so that a red build is visible immediately. | Must |

## Acceptance criteria

- **Given** a commit message like `Added stuff`, **when** I commit, **then** commitlint rejects it.
- **Given** a staged file with a lint error, **when** I commit, **then** the pre-commit hook blocks it.
- **Given** a fresh database, **when** I run `prisma migrate deploy`, **then** tables, CHECK constraints and indexes exist.
- **Given** a push to `main`, **when** CI runs, **then** typecheck, lint and tests run against a PostgreSQL service.

```mermaid What Sprint 0 put in place
flowchart LR
  C[commit] --> H1[pre-commit:<br/>lint-staged]
  H1 --> H2[commit-msg:<br/>commitlint]
  H2 --> P[push]
  P --> CI[CI: typecheck · lint · tests<br/>PostgreSQL service]
  DB[(PostgreSQL 16<br/>docker-compose)] --- M[Prisma schema +<br/>first migration]
```

## Delivered

<!-- commits:S0 -->

8 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `5454b04` | 11 Dec 21:33 | <span class="phase phase--chore">chore</span> | chore: initialize repository with README, LICENSE and .gitignore |
| `ed4e29f` | 11 Dec 21:47 | <span class="phase phase--chore">chore</span> | chore(backend): scaffold NestJS app with strict TypeScript |
| `1869269` | 11 Dec 21:51 | <span class="phase phase--chore">chore</span> | chore(backend): add ESLint, Prettier and editorconfig |
| `944b728` | 11 Dec 21:53 | <span class="phase phase--chore">chore</span> | chore: add Husky, lint-staged and commitlint for Conventional Commits |
| `4e5cc1c` | 11 Dec 21:56 | <span class="phase phase--chore">chore</span> | chore(backend): add docker-compose Postgres and .env.example |
| `3b5b637` | 11 Dec 22:15 | <span class="phase phase--chore">chore</span> | chore(backend): add Prisma with initial schema and first migration |
| `8333d56` | 11 Dec 22:16 | <span class="phase phase--chore">ci</span> | ci: run typecheck, lint and tests on every push and PR |
| `eb0a751` | 11 Dec 22:21 | <span class="phase phase--chore">chore</span> | chore(backend): relax unsafe-call lint rules in test files |

<!-- /commits -->

## Retrospective

| Went well | Changed |
|---|---|
| Tooling first meant every later commit was linted and formatted automatically. | The repository had been nested inside a home-directory git repo; it was initialised in the project folder instead. |
| CI existed before any feature, so the first feature commit was already gated. | Type-aware lint rules (`no-unsafe-call`) blocked intentionally red test commits; they were relaxed for test files only. |
