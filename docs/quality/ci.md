# CI pipeline

Every push to `main` and every pull request runs four jobs on GitHub Actions. A newer push to
the same ref cancels the older run.

```mermaid Jobs and what gates what
flowchart LR
  P([push / pull request]) --> BE
  P --> FE
  P --> DOC
  subgraph BE[Backend]
    direction TB
    b1[npm ci] --> b2[prisma migrate deploy<br/>PostgreSQL 16 service] --> b3[lint] --> b4[typecheck] --> b5[unit + integration<br/>coverage gates] --> b6[build]
  end
  subgraph FE[Frontend]
    direction TB
    f1[npm ci] --> f2[lint] --> f3[typecheck] --> f4[Vitest<br/>coverage gates] --> f5[build]
  end
  subgraph DOC[Docs]
    direction TB
    d1[npm ci] --> d2[vitepress build]
  end
  BE --> E2E
  FE --> E2E
  subgraph E2E[End to end]
    direction TB
    e1[migrate + seed] --> e2[install Chromium] --> e3[Playwright journey<br/>API + web app started by Playwright]
  end
```

| Job | Runs on | Artifacts |
|---|---|---|
| Backend | Node 20, `postgres:16-alpine` service | `backend-coverage` |
| Frontend | Node 20 | `frontend-coverage` |
| Docs | Node 20 | — |
| End to end | Node 20, `postgres:16-alpine`, Chromium | `playwright-report` on failure |

## Before code reaches CI

Local git hooks (Husky) run the cheap checks first:

```mermaid Local hooks
flowchart LR
  C[git commit] --> PC[pre-commit<br/>lint-staged: ESLint + Prettier<br/>on staged files only]
  PC --> CM[commit-msg<br/>commitlint: Conventional Commits]
  CM --> OK[commit created]
```

Hooks call the Node binaries directly instead of going through `npx`, so they add seconds, not
minutes.

## CI replayed locally

Before the first push, each job was replayed exactly: a fresh `git clone`, **Node 20**,
`npm ci`, and a brand-new empty database. This caught three problems that warm local runs had
hidden:

| Found | Symptom | Fix |
|---|---|---|
| Line endings | a Windows clone failed `npm run lint` with thousands of `Delete ␍` errors | `.gitattributes` pins LF for text files |
| Cold start | the first integration file's `beforeAll` passed Jest's 5 s limit, failing all 20 of its tests | 30 s budget for integration hooks; teardown tolerates failed setup |
| Production image | the pruned image ran `npx prisma`, which would download Prisma 7 and crash on boot | Prisma CLI is a production dependency, invoked from `node_modules` |
