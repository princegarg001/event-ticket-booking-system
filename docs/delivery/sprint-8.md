# Sprint 8 · Verification and docs

<span class="pill pill--done">Done</span><span class="pill pill--time">12 Dec · from 14:41</span><span class="pill">Hardening</span>

## Sprint goal

> Prove every CI job passes **before** the first push, by replaying it the way CI runs it, and
> document the system so a reader understands it in minutes.

## Stories

| ID | Story | Priority |
|---|---|---|
| S8-1 | As a maintainer, I want each CI job replayed on Node 20 in a fresh clone against an empty database, so that the first push is green. | Must |
| S8-2 | As an operator, I want the production image to boot reliably. | Must |
| S8-3 | As a contributor on Windows, I want a fresh clone to pass lint. | Must |
| S8-4 | As a reviewer, I want coverage to sit safely above its gates, with the gaps closed by real tests. | Must |
| S8-5 | As a reader, I want documentation with architecture views, sequence diagrams, sprints and decisions. | Must |

## Acceptance criteria

- **Given** a fresh clone and Node 20, **when** the backend, frontend and e2e jobs are replayed, **then** each passes.
- **Given** the production image, **when** it starts, **then** it runs the locked Prisma CLI, never a downloaded one.
- **Given** `core.autocrlf=true`, **when** I clone and lint, **then** there are no line-ending errors.
- **Given** the docs, **when** `vitepress build` runs in CI, **then** it succeeds and every diagram renders.

## What the replay found

```mermaid Findings, and where each was fixed
flowchart LR
  R[CI replay<br/>fresh clone · Node 20 · empty DB] --> F1[CRLF checkout fails lint]
  R --> F2[First integration file<br/>times out in beforeAll]
  R --> F3[Function coverage 0.4%<br/>above its gate]
  V[Deploy review] --> F4[Pruned image runs npx prisma<br/>→ downloads Prisma 7, crash-loop]
  D[Docs fact-check] --> F5[Password limit counted characters,<br/>bcrypt counts bytes]
  F1 --> X1[.gitattributes eol=lf]
  F2 --> X2[30 s integration hook budget<br/>+ safe teardown]
  F3 --> X3[tests for auth pages, retry policy,<br/>filters, pagination · gates raised]
  F4 --> X4[Prisma CLI in dependencies<br/>+ OpenSSL + exec node]
  F5 --> X5[red test, then MaxUtf8Bytes 72]
```

Writing this site meant checking every claim against the code. That check found one real
defect: the password limit was 72 *characters*, while bcrypt reads 72 *bytes*. It was fixed
test-first, like any other bug.

## Delivered

<!-- commits:S8 -->

26 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `2a79910` | 12 Dec 14:41 | <span class="phase phase--chore">chore</span> | chore: check out text files with lf on every platform |
| `48ba90b` | 12 Dec 14:42 | <span class="phase phase--fix">fix</span> | fix(deploy): run the locked prisma cli in the production image |
| `63e437e` | 12 Dec 15:03 | <span class="phase phase--fix">fix</span> | fix(backend): give integration setup a realistic cold-start budget |
| `1bc108d` | 12 Dec 15:04 | <span class="phase phase--red">test</span> | test(frontend): cover auth pages, retry policy, filters and paging |
| `8b0e9bc` | 12 Dec 15:04 | <span class="phase phase--red">test</span> | test(frontend): raise coverage gates to just below the new levels |
| `24250a1` | 12 Dec 15:04 | <span class="phase phase--chore">docs</span> | docs: use a real error code as the contract example |
| `13ae2fb` | 12 Dec 15:17 | <span class="phase phase--red">test</span> | test(auth): reject passwords longer than bcrypt's 72-byte limit |
| `a29cee4` | 12 Dec 15:19 | <span class="phase phase--fix">fix</span> | fix(auth): measure the password limit in bytes, not characters |
| `58e80e4` | 12 Dec 15:44 | <span class="phase phase--red">test</span> | test(config): parse cors origins into a normalised list |
| `55bc835` | 12 Dec 15:46 | <span class="phase phase--green">feat</span> | feat(config): accept bare hosts and lists in CORS_ORIGIN |
| `967cd0c` | 12 Dec 15:51 | <span class="phase phase--chore">docs</span> | docs: add a vitepress site with animated, theme-aware mermaid diagrams |
| `743a8bb` | 12 Dec 15:51 | <span class="phase phase--chore">docs</span> | docs: architecture views and sequence diagrams for every critical flow |
| `28a4df2` | 12 Dec 15:51 | <span class="phase phase--chore">ci</span> | ci: build the docs on every push and publish them to github pages |
| `2f2ffe1` | 12 Dec 15:51 | <span class="phase phase--chore">chore</span> | chore(deploy): run the web app on render beside the api |
| `d21f2b0` | 12 Dec 15:53 | <span class="phase phase--chore">docs</span> | docs: sprints, decisions, quality and operations pages |
| `36b82fc` | 12 Dec 15:57 | <span class="phase phase--chore">docs</span> | docs: report 196 backend tests after the config tests |
| `5913b28` | 12 Dec 16:02 | <span class="phase phase--chore">docs</span> | docs: point commit references at the published history |
| `2d4f40e` | 12 Dec 16:06 | <span class="phase phase--fix">fix</span> | fix(frontend): type router entries with the exported router props |
| `079e87d` | 12 Dec 16:16 | <span class="phase phase--chore">chore</span> | chore: credit AI help with an address no GitHub account can own |
| `e8630ed` | 12 Dec 18:09 | <span class="phase phase--chore">docs</span> | docs: use the real repository url in the clone instructions |
| `e90a593` | 12 Dec 18:16 | <span class="phase phase--red">test</span> | test(backend): every table has row-level security enabled |
| `6216f81` | 12 Dec 18:17 | <span class="phase phase--green">feat</span> | feat(db): enable row-level security on every table |
| `b2b8d19` | 12 Dec 18:20 | <span class="phase phase--chore">chore</span> | chore(deploy): host the database on supabase instead of render |
| `fb6412c` | 12 Dec 18:20 | <span class="phase phase--chore">docs</span> | docs: supabase deployment guide, ADR-012 and row-level security |
| `a8b14d2` | 12 Dec 18:50 | <span class="phase phase--red">test</span> | test(e2e): leave no trace and allow for a remote site's latency |
| `fd31619` | 12 Dec 18:50 | <span class="phase phase--refactor">perf</span> | perf(deploy): bcrypt cost 10 on the free 0.1-cpu instance |

<!-- /commits -->

## Retrospective

| Went well | Changed |
|---|---|
| Replaying CI exactly (clean clone, CI's Node version, empty database) found three failures that warm local runs had hidden. | "Works on my machine" is no longer accepted evidence: the replay is described in [CI pipeline](/quality/ci) so it can be repeated. |
| Coverage gaps were closed with behaviour tests, not by lowering a gate. | Documentation is checked against source, not memory: an example code (`EVENT_SOLD_OUT`) that never existed was removed from the README. |
