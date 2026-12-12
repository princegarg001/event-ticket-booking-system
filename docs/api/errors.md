# Error contract

Every error, from any layer, is an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem
document served as `application/problem+json`, with a stable machine-readable `code` that clients
branch on:

```json
{
  "type": "https://httpstatuses.io/422",
  "title": "Unprocessable Entity",
  "status": 422,
  "code": "INSUFFICIENT_SEATS",
  "detail": "Only 2 seats left; you asked for 3",
  "instance": "/bookings"
}
```

Validation failures add per-field messages:

```json
{
  "status": 400,
  "code": "VALIDATION_FAILED",
  "detail": "The request contains invalid fields",
  "errors": [{ "field": "tickets", "messages": ["tickets must not be less than 1"] }]
}
```

## One mapping, in one place

Domain errors carry a transport-agnostic `kind`. Only the `ProblemDetailsFilter` knows HTTP:

```mermaid From a thrown error to a response
flowchart LR
  E[Thrown anywhere] --> T{What is it?}
  T -- DomainError --> K{kind}
  K -- validation --> S400[400]
  K -- unauthorized --> S401[401]
  K -- forbidden --> S403[403]
  K -- not_found --> S404[404]
  K -- conflict --> S409[409]
  K -- rule_violation --> S422[422]
  T -- RequestValidationError --> V[400 VALIDATION_FAILED<br/>+ field errors]
  T -- Nest HttpException --> H[its status<br/>code from status]
  T -- anything else --> I[500 INTERNAL_ERROR<br/>logged · never leaked]
```

## Catalogue

| Code | Status | Meaning |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Body or query failed validation; see `errors[]` |
| `INVALID_VALUE` | 400 | A value object rejected its input (e.g. 0 tickets, start in the past) |
| `INVALID_CREDENTIALS` | 401 | Wrong email or password (deliberately vague) |
| `UNAUTHORIZED` | 401 | Missing, invalid or expired token |
| `FORBIDDEN` | 403 | Authenticated but lacking the required role |
| `NOT_BOOKING_OWNER` | 403 | Only the person who booked can cancel |
| `EVENT_NOT_FOUND` | 404 | No such event |
| `BOOKING_NOT_FOUND` | 404 | No such booking |
| `USER_NOT_FOUND` | 404 | The token's user no longer exists |
| `NOT_FOUND` | 404 | Unknown route |
| `EMAIL_ALREADY_REGISTERED` | 409 | An account with this email exists |
| `EVENT_CODE_TAKEN` | 409 | Event codes are unique (case-insensitive) |
| `EVENT_HAS_ACTIVE_BOOKINGS` | 409 | Cancel the bookings before deleting the event |
| `BOOKING_ALREADY_CANCELLED` | 409 | A booking can be cancelled once |
| `SEAT_RESERVATION_CONFLICT` | 409 | Lost the seat race on every retry (extremely rare) |
| `BOOKING_CANCELLATION_CONFLICT` | 409 | Lost the cancellation race on every retry |
| `EVENT_MODIFIED_CONCURRENTLY` | 409 | Lost the admin-edit race on every retry |
| `INSUFFICIENT_SEATS` | 422 | Fewer seats left than requested |
| `EVENT_ALREADY_STARTED` | 422 | No booking or added seats once an event starts |
| `CANCELLATION_WINDOW_CLOSED` | 422 | No cancellation once an event starts |
| `SEATS_BELOW_SOLD` | 422 | Capacity cannot drop below seats already sold |
| `IDEMPOTENCY_KEY_REUSED` | 422 | This key was used for a different booking request |
| `TOO_MANY_REQUESTS` | 429 | Rate limit exceeded |
| `INTERNAL_ERROR` | 500 | Unexpected; details are logged server-side only |

Stack traces, SQL and driver messages never reach the client. A test asserts this.

## How the web app uses it

The API client turns every problem document into an `ApiError(status, code, detail, errors)`.
Forms show `errors[]` next to their fields, dialogs show `detail`, and a `401` on an
authenticated call ends the session. Queries never retry a `4xx`.
