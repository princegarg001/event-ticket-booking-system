# Event Ticket Booking System

> A full-stack, test-driven event ticket booking platform built for the Incubyte Software Craftsperson assessment.

**Live demo:** _<add your Vercel/Render link here>_

---

## Project status & how to start

This repository ships as a **convention shell**: tooling, CI, Git templates, and the full
build plan are in place, but the application code is written from scratch, **test-first**,
following [`COMMIT_PLAN.md`](./COMMIT_PLAN.md). The `backend/` (NestJS) and `frontend/` (Vite)
apps are created during Milestone 0.

First steps (Antigravity + TDD):

```bash
git init
git config commit.template .gitmessage.txt   # per-commit AI trailer, no tool branding
docker compose up -d                          # local PostgreSQL
# then follow COMMIT_PLAN.md — Milestone 0 scaffolds backend/, Milestone 6 scaffolds frontend/
```

---

## Overview

A RESTful API (NestJS + TypeScript) backed by PostgreSQL, with a React + TypeScript + Tailwind single-page frontend. Users register, browse and search upcoming events, book tickets, and manage their bookings; admins manage events and seat inventory. The domain rules (seat availability, no past-event booking, frozen booking price, owner-only cancellation) live in a pure, framework-free domain layer and are driven entirely by tests.

- **Backend:** NestJS 10, TypeScript (strict), Prisma, PostgreSQL, Passport-JWT, class-validator, Swagger
- **Frontend:** React, TypeScript, Tailwind, Vite, TanStack Query, React Hook Form + Zod
- **Testing:** Jest + Supertest + Testcontainers (backend), React Testing Library + Playwright (frontend)
- **Architecture:** Hexagonal per feature module — dependencies point inward to the domain core

## Features

- Authentication: register, login, JWT-protected routes, role-based admin guard
- Events: create / update / delete (admin), list upcoming, search by name, venue, category, date range, price range
- Bookings: book tickets with full rule enforcement, add seats (admin), view my bookings, cancel
- Business rules: unique event code, whole-number ticket count within availability, no past-event booking, booking price frozen at purchase time, owner-only cancellation before start, no double cancellation
- Frontend: responsive SPA with a Book button that disables when sold out or started, a My Bookings page with conditional Cancel, and admin management screens

---

## Getting started

### Prerequisites

- Node.js 20 LTS and npm
- Docker (for local PostgreSQL) — or a PostgreSQL 16 instance

### 1. Clone and configure

```bash
git clone <your-repo-url>
cd event-ticket-booking-system
cp .env.example backend/.env   # then edit values (frontend uses VITE_API_URL)
```

### 2. Start the database

```bash
docker compose up -d        # starts PostgreSQL on localhost:5432
```

### 3. Backend

```bash
cd backend
npm install
npx prisma migrate dev      # applies migrations
npm run seed                # (optional) seed sample data
npm run start:dev           # API on http://localhost:3000  (Swagger at /api/docs)
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev                 # SPA on http://localhost:5173
```

The frontend expects the API base URL in `frontend/.env` (`VITE_API_URL=http://localhost:3000`).

---

## Running the tests

```bash
# Backend
cd backend
npm test                    # unit + integration
npm run test:cov            # with coverage report (coverage/ )

# Frontend
cd frontend
npm test                    # React Testing Library
npm run test:e2e            # Playwright end-to-end
```

## Test report

See `docs/test-report.md` (or `backend/coverage/lcov-report/index.html`) for the latest suite results and coverage summary.

| Suite | Tests | Coverage |
|---|---|---|
| Backend domain | _n_ | _xx%_ |
| Backend integration | _n_ | _xx%_ |
| Frontend | _n_ | _xx%_ |

---

## Architecture

```
backend/src/
  <feature>/
    domain/          # entities, value objects, rules, domain errors — no framework
    application/     # use cases, repository ports
    infrastructure/  # Prisma repositories, adapters
    interface/       # controllers, DTOs, guards
```

Dependencies point inward: `interface -> application -> domain`, and `infrastructure` implements the ports the inner layers declare. See the implementation plan for the full design.

---

## My AI Usage

> This section is mandatory for the assessment. Fill it in honestly and specifically.

**Tools used:** _e.g. Claude, Antigravity, GitHub Copilot._

**How I used them:**
- _e.g. Brainstormed the API and module structure with Claude._
- _e.g. Drafted integration-test skeletons, then wrote the domain rules and their unit tests by hand._
- _e.g. Used Antigravity for repository boilerplate and refactors._

**Reflection:**
- _What sped up, what I rejected or rewrote, where the AI was wrong and how I caught it, and what I learned about using AI responsibly inside a TDD workflow._

The complete, unedited AI chat history for this assessment is in the [`prompts/`](./prompts) folder.

---

## Design decisions & trade-offs

- _e.g. Domain kept free of Prisma via repository ports, so rules are unit-tested without a database._
- _e.g. Booking total stored on the record to freeze price at purchase time._
- _e.g. Seat safety under concurrency handled with a transactional conditional update._
