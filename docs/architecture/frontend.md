# Frontend architecture

The web app is a React 18 SPA built with Vite. Server state lives in TanStack Query, the URL
holds the search filters, and React Hook Form + Zod handle every form. There is no global
client-state store, because nothing needs one.

## Component tree and routes

```mermaid Providers, routes and guards
flowchart TB
  App --> QCP[QueryClientProvider]
  QCP --> AP[AuthProvider<br/>token · user · login · logout]
  AP --> BR[BrowserRouter]
  BR --> Shell[AppShell<br/>header · responsive nav]
  Shell --> R1["/ · EventsPage"]
  Shell --> R2["/login · LoginPage"]
  Shell --> R3["/register · RegisterPage"]
  Shell --> G1{RequireAuth}
  G1 --> R4["/bookings · MyBookingsPage"]
  Shell --> G2{RequireAdmin}
  G2 --> R5["/admin/events · AdminEventsPage"]
  Shell --> R6["* · NotFoundPage"]
  G1 -. not signed in .-> R2
  G2 -. not an admin .-> R1
```

```
src/
  pages/            one component per route
  features/
    auth/           AuthProvider, LoginForm, RegisterForm, useAuth
    events/         EventCard, BookButton, EventFiltersBar, useEventFilters
    bookings/       BookingDialog, BookingRow
    admin/          EventForm, AddSeatsForm
  components/
    ui/             Button, Dialog, ConfirmDialog, TextField, Pagination, …
    layout/         AppShell, AuthCard, RouteGuards
  lib/api/          client (fetch + problem+json), endpoints, types
  lib/              query-client, idempotency, format (cents ⇄ display), errors
```

## Data flow

```mermaid From a click to fresh data
flowchart LR
  UI[Component] -->|useQuery key| QC[(Query cache)]
  QC -->|miss or stale| EP[api.* endpoints]
  EP --> CL[apiFetch<br/>Bearer token<br/>JSON in / out]
  CL -->|2xx| QC
  CL -->|problem+json| ERR[ApiError<br/>status · code · field errors]
  CL -->|401 with a token| EXP[clear token<br/>emit auth-expired]
  EXP --> AP[AuthProvider signs out]
  UI -->|useMutation| EP
  EP -->|onSettled| INV[invalidate events / bookings]
  INV --> QC
```

| Query key | Used by | Invalidated when |
|---|---|---|
| `['events', filters]` | EventsPage | a booking succeeds, or fails because the event changed; a cancellation; any admin change |
| `['events', 'admin', filters]` | AdminEventsPage | any admin change |
| `['bookings', 'mine', params]` | MyBookingsPage | a booking or cancellation succeeds |

Queries retry transient failures at most twice and **never retry a 4xx**, because a client
error will not fix itself.

## Search state lives in the URL

`useEventFilters` reads and writes `?name=&venue=&category=&from=&to=&minPrice=&maxPrice=&page=`,
so searches are shareable, survive a refresh, and work with the back button. Free-text fields
are debounced (300 ms). Any filter change resets paging. Prices are typed in major units
and converted to integer cents only at the API boundary.

## The booking dialog

```mermaid Booking dialog
stateDiagram-v2
  direction LR
  [*] --> Choosing: open (new Idempotency-Key)
  Choosing --> Submitting: Confirm
  Submitting --> Booked: 201 (or replayed 201)
  Submitting --> Failed: 409 / 422 problem
  Submitting --> Failed: network error
  Failed --> Submitting: Retry (same key)
  Failed --> Choosing: change ticket count
  Booked --> [*]: close (events + bookings refetch)
```

The key is minted once per dialog with `crypto.randomUUID()` (with a fallback where that is
unavailable) and reused on every retry. A lost response followed by a retry therefore returns
the original booking instead of creating a second one. The ticket count is clamped to
`1..availableSeats`, and the live total is computed in cents.

## Session lifecycle

- The token is stored in `localStorage`. On load, `AuthProvider` restores the session by calling
  `GET /auth/me` and drops the token if the call fails.
- A `401` on any authenticated call clears the token and emits one `auth-expired` event.
  The provider listens and signs the user out everywhere.
- Route guards wait for session restore (`initialising`) before deciding, so a refresh on
  `/bookings` does not bounce a signed-in user to the login page.

See [Security](/operations/security) for the trade-off of storing the token in `localStorage`.
