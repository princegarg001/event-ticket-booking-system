# Ways of working

## Test-driven, in small commits

```mermaid The loop behind every story
stateDiagram-v2
  direction LR
  [*] --> Red: write the smallest failing test
  Red --> Green: write the least code that passes
  Green --> Refactor: improve names and boundaries,<br/>tests stay green
  Refactor --> Red: next rule
  Refactor --> Commit: story done
  Commit --> [*]
```

- One logical change per commit, so a reviewer can follow the red, then green, then refactor
  cycle in the history.
- Failing tests are committed on their own (`test: …`) before the code that passes them
  (`feat: …`). The branch tip is always green; a red tip is never pushed.
- Lint rules that would block an intentionally red test (`no-unsafe-call`, `no-unsafe-return`)
  are relaxed **in test files only**.

## Trunk-based, in small commits

The work was done trunk-based: small commits straight onto `main`, each one passing the local
hooks, with the tip always green. A slice of the real history:

```mermaid Sprint 2 on main, as committed
gitGraph
  commit id: "7a630e7 test"
  commit id: "5453be3 feat"
  commit id: "e54bec7 test"
  commit id: "2188669 feat"
  commit id: "69bda56 test"
  commit id: "29fe4ab feat"
  commit id: "77d332b test"
  commit id: "46f835d feat"
```

With a team and a remote, the same rhythm moves onto short-lived branches merged through pull
requests once CI is green.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), enforced by
commitlint:

```
<type>(<scope>): <imperative summary, lower case, ≤ 72 chars>

<why, wrapped at 72>

Co-authored-by: Claude <claude@anthropic.invalid>
```

The co-author address uses the reserved `.invalid` domain on purpose. GitHub credits any
`<login>@users.noreply.github.com` address to that account, so a placeholder like
`AI@users.noreply.github.com` would list an unrelated person as a contributor.

| Type | Used for |
|---|---|
| `test` | a failing test (red), or tests that pin existing behaviour |
| `feat` | the change that makes it pass (green) |
| `refactor` | structure only; behaviour unchanged |
| `fix` | a defect, including in tooling or CI |
| `perf` | speed, with no behaviour change |
| `chore` / `ci` / `docs` | tooling, pipeline, documentation |

## AI attribution policy

- Every commit an AI tool helped with carries an honest `Co-authored-by` trailer.
- No "generated with" banners, logos or session links in commits or pull requests.
- The author of every commit is the human developer.
- AI output is held to the same gates as any other code: tests first, lint, typecheck,
  coverage, review.

## Quality gates, from keyboard to main

| Gate | Where | Blocks |
|---|---|---|
| ESLint + Prettier on staged files | pre-commit hook | unformatted or lint-failing code |
| commitlint | commit-msg hook | non-conventional messages |
| typecheck, lint, unit + integration, coverage | CI backend job | any regression |
| typecheck, lint, Vitest, coverage, build | CI frontend job | any regression |
| VitePress build | CI docs job | broken docs |
| Playwright journey | CI e2e job | a broken user journey on the real stack |
