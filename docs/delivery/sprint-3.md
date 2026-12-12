# Sprint 3 · Search

<span class="pill pill--done">Done</span><span class="pill pill--time">12 Dec · 00:23–00:35</span><span class="pill">2 commits</span><span class="pill">Milestone 3</span>

## Sprint goal

> Visitors find events by any combination of name, venue, category, dates and price, and the
> search stays fast as the catalogue grows.

## Stories

| ID | Story | Priority |
|---|---|---|
| S3-1 | As a visitor, I want to search by part of an event's name or venue, ignoring case. | Must |
| S3-2 | As a visitor, I want to filter by category, a date range and a price range. | Must |
| S3-3 | As a visitor, I want filters to combine, and an empty result when nothing matches. | Must |
| S3-4 | As the business, I want search to stay index-backed. | Should |

## Acceptance criteria

- **Given** "Jazz Night" and "Rock Night", **when** I search `jazz`, **then** only "Jazz Night" is returned.
- **Given** a search for `%` or `_`, **when** it runs, **then** it matches those literal characters, not everything.
- **Given** `from`, `to`, `minPriceCents` and `maxPriceCents`, **when** combined with a name, **then** all bounds apply (inclusive).
- **Given** no matches, **then** `200` with `items: []` and `total: 0`.

## One suite, two adapters

```mermaid The contract suite keeps the fake honest
flowchart LR
  S[event-search.contract.ts<br/>name · venue · category · dates · prices · combined · escaping] --> M[InMemoryEventRepository<br/>unit project]
  S --> P[PrismaEventRepository<br/>integration project, PostgreSQL]
  P -->|caught| B[Prisma contains does not<br/>escape % and _]
  B --> F[escapeLike before ILIKE]
```

## Delivered

<!-- commits:S3 -->

2 commits.

| Commit | When | Type | Message |
|---|---|---|---|
| `1105201` | 12 Dec 00:23 | <span class="phase phase--red">test</span> | test(events): search by name, venue, category, date and price ranges |
| `7b38c38` | 12 Dec 00:35 | <span class="phase phase--green">feat</span> | feat(events): search by name, venue, category, date and price ranges |

<!-- /commits -->

## Retrospective

| Went well | Changed |
|---|---|
| Writing the search rules once, as a contract, gave every filter both a fast and a real-SQL test from two commits. | The PostgreSQL run exposed that a search for `%` matched every event; LIKE metacharacters are now escaped. |
| `pg_trgm` GIN indexes make `ILIKE '%q%'` index-backed. | |
