# Introduction

Ticketly is a full-stack event ticket booking system built for the Incubyte Software
Craftsperson assessment. Visitors browse and search upcoming events, sign up, book tickets and
cancel them. Admins manage the catalogue. The interesting part is not the CRUD: it is keeping
seat counts, prices and bookings **correct when many people act at once**.

![Upcoming events](../screenshots/01-events.png)

## Who uses it

```mermaid Actors and what they can do
flowchart LR
  V([Visitor]) --> B1[Browse and search upcoming events]
  V --> B2[Register / log in]
  C([Customer]) --> C1[Book tickets]
  C --> C2[See my bookings]
  C --> C3[Cancel before the event starts]
  A([Admin]) --> A1[Create, edit, delete events]
  A --> A2[Add seats to an event]
  C -. is a .-> V
  A -. is a .-> C
```

## Business rules

These rules are the specification. Each one is enforced in the domain **and** backed by the
database (see [Domain model](/architecture/domain) and [Data model](/architecture/data-model)).

| # | Rule | Error code when broken |
|---|---|---|
| R1 | Every event has a unique code (case-insensitive) | `EVENT_CODE_TAKEN` |
| R2 | A booking is for a whole number of tickets, at least one | `INVALID_VALUE` |
| R3 | You cannot book more seats than are available | `INSUFFICIENT_SEATS` |
| R4 | You cannot book an event that has started | `EVENT_ALREADY_STARTED` |
| R5 | The price is frozen at purchase; later price changes never touch a booking | — |
| R6 | Only the owner can cancel, only before the event starts, and only once | `NOT_BOOKING_OWNER`, `CANCELLATION_WINDOW_CLOSED`, `BOOKING_ALREADY_CANCELLED` |
| R7 | Cancelling returns the seats to the event | — |
| R8 | An event's capacity can never drop below the seats already sold | `SEATS_BELOW_SOLD` |
| R9 | An event with confirmed bookings cannot be deleted | `EVENT_HAS_ACTIVE_BOOKINGS` |
| R10 | Admin-only operations require the `ADMIN` role; registration can never grant it | `403 FORBIDDEN` |

## Screens

| | |
|---|---|
| ![Booking dialog](../screenshots/02-booking-dialog.png) | ![My bookings](../screenshots/03-my-bookings.png) |
| ![Admin console](../screenshots/04-admin.png) | ![Mobile](../screenshots/05-mobile.png) |

## Where to go next

- **[System overview](/architecture/overview)**: the containers and how a request travels.
- **[Booking under concurrency](/flows/booking)**: why the system cannot oversell.
- **[Sprint overview](/delivery/sprints)**: how the work was planned and delivered.
