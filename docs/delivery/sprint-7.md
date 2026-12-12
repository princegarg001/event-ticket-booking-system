# Sprint 7 · Quality and ship

<span class="pill pill--done">Done</span><span class="pill pill--time">12 Dec · 03:29–03:53</span><span class="pill">9 commits</span><span class="pill">Milestone 7</span>

## Sprint goal

> Give a reviewer evidence they can trust (enforced coverage, a full-stack CI job, a measured
> test report) and make the system deployable.

## Stories

| ID | Story | Priority |
|---|---|---|
| S7-1 | As a reviewer, I want coverage thresholds enforced, so that quality cannot silently drop. | Must |
| S7-2 | As a reviewer, I want CI to run the frontend and the end-to-end journey too. | Must |
| S7-3 | As a reviewer, I want a test report generated from real runs. | Must |
| S7-4 | As an operator, I want one-click deploy configs for the API and the web app. | Should |
| S7-5 | As a reader, I want a README with setup, screenshots and an honest AI-usage section. | Must |

## Acceptance criteria

- **Given** coverage drops below a gate, **then** `npm run test:cov` fails.
- **Given** a push, **then** backend, frontend and e2e jobs run, and e2e only after both pass.
- **Given** the Render blueprint, **then** it provisions PostgreSQL 16, the API container with a generated `JWT_SECRET`, and a `/health` check.

## Delivered

<!-- commits:S7 -->

9 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `36b562d` | 12 Dec 03:29 | <span class="phase phase--red">test</span> | test(frontend): cover pages, route guards and the session lifecycle |
| `0889a65` | 12 Dec 03:32 | <span class="phase phase--red">test</span> | test: add coverage thresholds for backend and frontend |
| `af59461` | 12 Dec 03:46 | <span class="phase phase--fix">fix</span> | fix(frontend): give async queries headroom under coverage load |
| `9647458` | 12 Dec 03:47 | <span class="phase phase--chore">ci</span> | ci: add frontend and full-stack e2e jobs, upload coverage artifacts |
| `1ee16e9` | 12 Dec 03:47 | <span class="phase phase--fix">fix</span> | fix(ci): keep dev dependencies installed in the e2e job |
| `b06e098` | 12 Dec 03:48 | <span class="phase phase--chore">chore</span> | chore: add render blueprint for the api and vercel config for the spa |
| `77d4598` | 12 Dec 03:52 | <span class="phase phase--chore">docs</span> | docs: generate the test report from measured suite results |
| `870bc79` | 12 Dec 03:53 | <span class="phase phase--chore">docs</span> | docs: add architecture notes and design trade-offs |
| `07178e6` | 12 Dec 03:53 | <span class="phase phase--chore">docs</span> | docs: write readme with setup, run, screenshots and my ai usage |

<!-- /commits -->

## Retrospective

| Went well | Changed |
|---|---|
| Coverage gates set just below measured levels: strict, not flaky. | Coverage reported 0/0 because the two Jest projects had different root directories; they now share one, and the reports merge. |
| | `findByRole` timed out under coverage load; async utilities get a 5 s budget. |
| | The CI e2e job set `NODE_ENV=production`, which skips dev dependencies; caught in review. |
| | README test counts were corrected after re-measuring. |
