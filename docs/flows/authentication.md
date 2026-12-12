# Authentication

Routes are **protected by default**: a global JWT guard runs on every request, and public routes
opt out explicitly with `@Public()`. Admin routes add `@Roles('ADMIN')`.

## Register and log in

```mermaid Registration, login and an authenticated call
sequenceDiagram
  autonumber
  actor U as User
  participant W as Web app
  participant API as API
  participant DB as PostgreSQL

  U->>W: name, email, password
  W->>API: POST /auth/register
  Note over API: ValidationPipe rejects unknown fields<br/>(a client cannot send role: ADMIN)
  API->>API: bcrypt hash (cost 12)
  API->>DB: INSERT user (email unique)
  API-->>W: 201 {id, email, name, role: USER}
  W->>API: POST /auth/login
  API->>DB: find user by email
  API->>API: bcrypt compare
  API-->>W: 200 {accessToken, user}
  Note over W: store token, set user
  W->>API: GET /bookings/me · Authorization: Bearer …
  Note over API: JWT guard verifies signature and expiry,<br/>attaches {sub, role}
  API-->>W: 200 my bookings
```

## Login does not reveal who is registered

```mermaid Same answer, same cost, for every failure
flowchart LR
  L([POST /auth/login]) --> F{user found?}
  F -- yes --> C[bcrypt.compare<br/>with the real hash]
  F -- no --> D[bcrypt.compare<br/>with a decoy hash]
  C --> M{match?}
  D --> X[always false]
  M -- yes --> T[200 + JWT]
  M -- no --> E[401 INVALID_CREDENTIALS]
  X --> E
```

An unknown email still costs one bcrypt comparison, against a decoy hash made with the same
configured cost. Response time therefore cannot be used to discover registered addresses. Every
failure returns the same vague message.

## Guards in order

```mermaid Every request
flowchart LR
  R[request] --> T[ThrottlerGuard<br/>global budget<br/>+ stricter on /auth]
  T --> J{JwtAuthGuard}
  J -- "@Public()" --> H[handler]
  J -- valid token --> RG{RolesGuard}
  J -- missing / invalid --> U[401]
  RG -- "no @Roles or role matches" --> H
  RG -- role missing --> F[403]
```

## Token contents and lifetime

| Claim | Meaning |
|---|---|
| `sub` | user id |
| `role` | `USER` or `ADMIN` |
| `exp` | expiry, from `JWT_EXPIRES_IN` (default `1d`) |

The web app keeps the token in `localStorage`, restores the session with `GET /auth/me` on load,
and signs out everywhere on the first `401`. The trade-offs, and the refresh-token design that
would replace this, are in [Security](/operations/security).
