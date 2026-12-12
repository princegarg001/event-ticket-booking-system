# Deployment

Production is assembled from three free services:

- **Supabase** hosts PostgreSQL.
- **Render** runs the API (Docker) and the web app (static site) from one Blueprint (`render.yaml`).
- **GitHub Pages** hosts this documentation, through `.github/workflows/docs.yml`.

```mermaid Production topology
flowchart LR
  U([Browser]) -->|HTTPS| W[ticketly-web<br/>Render static site<br/>SPA rewrites · security headers<br/>immutable /assets]
  U -->|HTTPS JSON<br/>CORS: web origin only| A[ticketly-api<br/>Render web service<br/>Docker · Node 20 Alpine · non-root]
  A -->|TLS · Session pooler<br/>IPv4 · port 5432| S[Supavisor]
  S --> D[(Supabase PostgreSQL<br/>RLS on every table)]
  X([Supabase REST API<br/>anon key]) -. blocked by RLS .-> D
  H([Render health check]) -.->|GET /health| A
  R([Reader]) -->|HTTPS| P[GitHub Pages<br/>this documentation]
```

## 1. Database on Supabase

1. [supabase.com](https://supabase.com) → **New project**. Pick the region closest to your Render
   region, and keep the database password safe.
2. **Connect** (top bar) → **Session pooler** → copy the URI. It looks like:

   ```
   postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
   ```

3. Append `?sslmode=require&connection_limit=5`. This is the `DATABASE_URL` for the API.
   If the password has special characters, URL-encode them (for example, `@` becomes `%40`).

Why these choices:

| Choice | Reason |
|---|---|
| **Session pooler**, not the direct host | The direct host is IPv6-only on Supabase's free plan, and Render's outbound traffic is IPv4. The session pooler is IPv4 and supports everything Prisma uses: prepared statements, transactions and migrations. |
| `connection_limit=5` | Prisma sizes its pool from the CPU count it detects, which on a shared host can exceed the pooler's per-project client limit. Five connections are plenty for this API. |
| `sslmode=require` | Encrypts the connection between Render and Supabase. |

The API applies migrations itself on start (`prisma migrate deploy`), so the Supabase database
needs no manual setup. The migrations create the tables, CHECK constraints, `pg_trgm` and its
indexes, and turn on **row-level security** for every table (see [Security](/operations/security)).

## 2. API and web app on Render

1. Render dashboard → **New → Blueprint** → choose this GitHub repository.
2. Render asks for the values it cannot know in advance:

   | Service | Variable | Value |
   |---|---|---|
   | `ticketly-api` | `DATABASE_URL` | the Supabase Session-pooler URL from step 1 |
   | `ticketly-api` | `CORS_ORIGIN` | the web app's address, e.g. `https://ticketly-web.onrender.com` |
   | `ticketly-web` | `VITE_API_URL` | the API's address, e.g. `https://ticketly-api.onrender.com` |

3. **Apply.** Render builds the API image (migrations run on start against Supabase) and builds
   the web app.
4. Load demo data once, from your machine, with the same URL:

   ```bash
   cd backend
   DATABASE_URL="<Supabase Session-pooler URL>" npm run seed
   ```

5. If Render gave a service a different `onrender.com` address than the one you entered,
   correct the value in that service's **Environment** tab. Redeploy the web app after changing
   `VITE_API_URL`, because the URL is compiled into the bundle.

```mermaid What is configured where
flowchart TB
  SB[(Supabase project)] -->|Session pooler URL<br/>you paste| API[ticketly-api<br/>Docker, free]
  BP[render.yaml] --> API
  BP --> WEB[ticketly-web<br/>static, free]
  BP -->|JWT_SECRET<br/>generateValue| API
  WEB -. CORS_ORIGIN<br/>you enter .-> API
  API -. VITE_API_URL<br/>you enter .-> WEB
```

::: warning Free-plan behaviour
A free Render web service sleeps after a period of inactivity, so the first request after a
pause takes up to a minute. A free Supabase project pauses after a week without activity;
resume it from the Supabase dashboard (your data is kept).
:::

## API container

```mermaid What the image does on start
flowchart LR
  B[build stage<br/>npm ci · prisma generate<br/>nest build · prune dev deps] --> I[runtime image<br/>node_modules + dist + prisma<br/>runs as user node]
  I --> M[prisma migrate deploy<br/>locked CLI version]
  M --> S[exec node dist/main.js<br/>receives SIGTERM directly]
  S --> HC[HEALTHCHECK GET /health]
```

- Two stages: the runtime image has production dependencies and compiled output only, and runs
  as the unprivileged `node` user.
- OpenSSL is installed in both stages, so Prisma selects the right query engine on Alpine.
- Pending migrations are applied on start with the **locked** Prisma CLI. It is a production
  dependency, so a boot never downloads a different Prisma version.
- `exec` makes Node the container's main process, so `SIGTERM` triggers Nest's graceful shutdown.
- `CORS_ORIGIN` accepts a comma-separated list. A bare host such as `x.onrender.com` is treated
  as `https://x.onrender.com`.

| API variable | Source |
|---|---|
| `DATABASE_URL` | Supabase Session pooler, entered when the Blueprint is created |
| `JWT_SECRET` | generated by Render |
| `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`, `NODE_ENV` | set in the Blueprint |
| `CORS_ORIGIN` | entered when the Blueprint is created |
| `PORT` | provided by Render; the API reads it |

## Documentation on GitHub Pages

```mermaid Docs pipeline
flowchart LR
  P([push to main<br/>touching docs/]) --> B[build job<br/>npm ci · vitepress build<br/>DOCS_BASE=/repo/]
  B --> U[upload Pages artifact]
  U --> D[deploy job<br/>actions/deploy-pages]
  D --> L[https://&lt;user&gt;.github.io/&lt;repo&gt;/]
```

The repository's **Settings → Pages → Source** must be **GitHub Actions**. Every pull request
also builds the docs in CI, so a broken page never reaches `main`. After a force-push, start the
workflow by hand (**Actions → Docs → Run workflow**), because path filters may not fire.

## Other hosts

The web app also runs on Vercel (`frontend/vercel.json`: SPA rewrites, security headers,
immutable assets). The API image runs on any container platform that provides `DATABASE_URL`,
`JWT_SECRET` and `CORS_ORIGIN`, and the database can be any PostgreSQL 15+ with `pg_trgm`.
