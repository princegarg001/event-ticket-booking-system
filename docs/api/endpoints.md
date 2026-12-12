# Endpoints

Base URL: `http://localhost:3000` in development. Interactive OpenAPI docs are served by the API
at **`/api/docs`**. All bodies are JSON; all money is **integer cents**; all times are ISO 8601.

```mermaid Resources and who may call them
flowchart LR
  subgraph Public
    A1[POST /auth/register]
    A2[POST /auth/login]
    E1[GET /events]
    E2[GET /events/:id]
    H[GET /health]
  end
  subgraph Authenticated
    A3[GET /auth/me]
    B1[POST /bookings]
    B2[GET /bookings/me]
    B3[POST /bookings/:id/cancel]
  end
  subgraph Admin
    E3[POST /events]
    E4[PATCH /events/:id]
    E5[DELETE /events/:id]
    E6[POST /events/:id/seats]
  end
```

## Auth

| Method | Path | Access | Body | Success |
|---|---|---|---|---|
| `POST` | `/auth/register` | public, strict rate limit | `{ name ≤100, email ≤254, password 8–72 }` | `201` user (never the hash) |
| `POST` | `/auth/login` | public, strict rate limit | `{ email, password }` | `200 { accessToken, user }` |
| `GET` | `/auth/me` | authenticated | — | `200` user |

Unknown body fields are rejected (`400`), so registration can never set a role.

## Events

| Method | Path | Access | Body / query | Success |
|---|---|---|---|---|
| `GET` | `/events` | public | `name, venue, category, from, to, minPriceCents, maxPriceCents, limit, offset` | `200` page of upcoming events |
| `GET` | `/events/:id` | public | — | `200` event |
| `POST` | `/events` | admin | `{ code ≤32, name ≤200, description?, venue ≤200, category ≤60, startsAt, priceCents, totalSeats }` | `201` event |
| `PATCH` | `/events/:id` | admin | any subset of the create fields | `200` event |
| `DELETE` | `/events/:id` | admin | — | `204` |
| `POST` | `/events/:id/seats` | admin | `{ count ≥1 }` | `200` event |

Search filters combine with AND. `name` and `venue` are case-insensitive substring matches,
`from`/`to` bound the start time, and prices are inclusive cents. Results are ordered by start
time (then id, for stable pages).

```json
GET /events?name=jazz&maxPriceCents=5000&limit=12&offset=0

{
  "items": [
    {
      "id": "6f0c…",
      "code": "JAZZ-NIGHT",
      "name": "Jazz Night",
      "venue": "Blue Note Hall",
      "description": "An evening of live jazz",
      "category": "music",
      "startsAt": "2027-01-15T14:30:00.000Z",
      "priceCents": 4500,
      "totalSeats": 120,
      "availableSeats": 37,
      "soldOut": false
    }
  ],
  "total": 1,
  "limit": 12,
  "offset": 0
}
```

## Bookings

| Method | Path | Access | Body / query | Success |
|---|---|---|---|---|
| `POST` | `/bookings` | authenticated; optional `Idempotency-Key` header (≤100 chars) | `{ eventId: uuid, tickets ≥1 }` | `201` booking + `Idempotent-Replayed: true \| false` |
| `GET` | `/bookings/me` | authenticated | `status?=CONFIRMED\|CANCELLED, limit, offset` | `200` page, newest first |
| `POST` | `/bookings/:id/cancel` | owner | — | `200` cancelled booking |

```json
POST /bookings
Idempotency-Key: 3f1d2c8e-…

{ "eventId": "6f0c…", "tickets": 2 }

201 Created
Idempotent-Replayed: false
{
  "id": "b81e…",
  "eventId": "6f0c…",
  "status": "CONFIRMED",
  "tickets": 2,
  "unitPriceCents": 4500,
  "totalCents": 9000,
  "createdAt": "2026-12-12T09:12:44.120Z",
  "cancelledAt": null,
  "cancellable": true,
  "event": { "id": "6f0c…", "code": "JAZZ-NIGHT", "name": "Jazz Night", "venue": "Blue Note Hall", "startsAt": "2027-01-15T14:30:00.000Z" }
}
```

## Health

`GET /health` → `200 { "status": "ok", "database": "up" }` only when PostgreSQL answers, and
`503` otherwise. It serves as both liveness and readiness for load balancers.

## Pagination

Every list takes `limit` (1–100) and `offset` (≥ 0). It returns
`{ items, total, limit, offset }`, read from one consistent snapshot.
