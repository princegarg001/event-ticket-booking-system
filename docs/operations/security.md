# Security

```mermaid Layers a request passes
flowchart LR
  R[Request] --> HL[helmet<br/>security headers]
  HL --> CO[CORS<br/>configured origins only]
  CO --> TH[Rate limits<br/>global + strict on /auth]
  TH --> JW[JWT guard<br/>protected by default]
  JW --> RO[Roles guard<br/>ADMIN routes]
  RO --> VA[Validation<br/>whitelist · reject unknown fields]
  VA --> DO[Domain rules<br/>owner-only cancel, …]
  DO --> DB[(Constraints<br/>CHECK · unique)]
```

## Controls

| Threat | Control |
|---|---|
| Password theft from a database leak | bcrypt: cost 12 by default, 10 on the free 0.1-CPU production instance (OWASP's minimum), where cost 12 took ~2.5 s per login. Each hash stores its own cost, so changing it never invalidates existing passwords |
| Silent password truncation | bcrypt ignores input after byte 72, so validation limits passwords to 72 **UTF-8 bytes** (not characters) |
| Account enumeration through login timing | unknown emails are compared against a decoy hash of the same cost; one vague error for every failure |
| Credential stuffing, brute force | stricter rate limit on `/auth/login` and `/auth/register` (10/min by default), plus a global budget |
| Privilege escalation at sign-up | unknown body fields are rejected; registration can never set `role` |
| Forgotten authorisation on a new route | a global JWT guard; public routes must opt out explicitly with `@Public()` |
| Acting on someone else's booking | ownership checked in the domain, **before** revealing the booking's state |
| Injection | Prisma parameterisation; the two raw statements use tagged-template parameters; LIKE input is escaped |
| Information leakage in errors | unexpected errors become a generic `500 INTERNAL_ERROR`; stack traces and SQL stay in server logs (tested) |
| Clickjacking, MIME sniffing | `helmet` on the API; `X-Frame-Options: DENY` and `nosniff` on the web app |
| Cross-origin abuse | CORS restricted to configured origins |
| Misconfiguration | configuration validated with zod at boot; a short `JWT_SECRET` stops the app from starting |
| Wrong client IPs behind a proxy | `trust proxy` set to one hop, so rate limits see the real client |
| Secrets in git | `.env` files are ignored; only `.env.example` is committed |
| Data exposed by the hosting platform's REST API | Supabase serves the `public` schema over HTTP to anyone holding its public anon key. A migration enables **row-level security on every table with no policies**, so that path returns nothing; the app connects as the tables' owner and is unaffected (tested) |
| Database traffic in transit | the API connects to Supabase with `sslmode=require` |

## Known trade-offs

- **Token in `localStorage`.** It is readable by injected script. Mitigated by React's escaping
  and no `dangerouslySetInnerHTML`. The planned fix is a short-lived access token plus a rotating
  refresh token in an `httpOnly`, `SameSite` cookie.
- **Role inside the JWT.** A demoted admin keeps admin access until the token expires (1 day by
  default). Shorter lifetimes with refresh tokens close the window.
