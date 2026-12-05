<div align="center">

<img src="docs/logo.svg" alt="RepLadder logo" width="88" height="88" />

# RepLadder

**A strength-training log that plans your next session for you: build routines, tick off
pre-filled sets, and let double progression decide when to add reps and when to add weight.**

[![CI](https://github.com/YOUR-USERNAME/repladder/actions/workflows/ci.yml/badge.svg)](https://github.com/YOUR-USERNAME/repladder/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-11-e0234e?logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white)

</div>

![RepLadder dashboard](docs/screenshots/dashboard.png)

## Why

Most workout trackers are good notebooks: they remember what you did. The hard question in the gym
is a different one: **what should I lift today?** Answering it means flipping back through old
sessions and applying a rule in your head while resting between sets.

RepLadder applies the rule for you. Each routine slot has a rep range (say 6–10) and an increment
(say +2.5 kg). Every time you start a workout, the sets are already filled in with the right weight
and target reps, together with a one-line reason: _"All sets hit 10 reps last time. Add 2.5 kg."_
Stall twice at the same weight and it deloads you. You just lift, tap ✓ and rest.

## Features

- **Next-session planning with double progression**: add reps until every set reaches the top of
  the range, then add weight; repeat after a miss, deload ~10 % after two misses in a row.
  [How it works →](docs/explanation/progression.md)
- **Fast set logging**: pre-filled sets, one-tap completion that updates instantly, a rest timer
  per exercise, add/remove sets and exercises mid-workout, RPE and notes.
- **Routines** with ordered exercises, rep ranges, increments, start weights and rest times.
- **Personal records** detected when you finish: heaviest weight, estimated 1RM (Epley) and session
  volume, each with the previous best.
- **Weekly goal and streaks** computed in your own time zone (Monday-based weeks).
- **Progress views**: per-exercise charts of estimated 1RM, top set and volume; weekly volume by
  muscle group; full history with pagination.
- **Exercise library** of 30 built-in movements plus your own custom exercises.
- **Responsive UI** with a bottom tab bar on phones.
- **Documented REST API** with OpenAPI 3 ([spec](docs/openapi.yaml), Swagger UI at `/api/docs` in
  development).
- **Solid foundations**: JWT auth with rate-limited sign-in, strict validation, consistent error
  format, ownership checks, database constraints for every invariant, migrations, deterministic
  seed data, Docker Compose, CI.

## Screenshots

| Next-session plan                                                    | Live workout logger                                                    |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| ![Routine with next session plan](docs/screenshots/routine-plan.png) | ![Workout logger with rest timer](docs/screenshots/workout-logger.png) |
| **Workout summary with PRs**                                         | **Exercise progress**                                                  |
| ![Workout summary](docs/screenshots/workout-summary.png)             | ![Estimated 1RM chart](docs/screenshots/exercise-progress.png)         |

<p align="center">
  <img src="docs/screenshots/mobile-dashboard.png" alt="Mobile dashboard" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/mobile-workout.png" alt="Mobile workout logger" width="260" />
</p>

All screenshots are real captures of the seeded demo, taken by the browser smoke test
(`npm run smoke`).

## Tech stack

| Layer   | Technology                                                                                                  |
| ------- | ----------------------------------------------------------------------------------------------------------- |
| Web app | React 19, TypeScript, Vite 7, React Router 7, TanStack Query 5, Tailwind CSS 4                              |
| API     | NestJS 11, TypeScript, class-validator, @nestjs/swagger, @nestjs/throttler, helmet                          |
| Data    | PostgreSQL 16, TypeORM 0.3 (migrations, entities), `pg`                                                     |
| Auth    | JWT (HS256) bearer tokens, bcrypt                                                                           |
| Testing | Jest + Supertest (API, against real PostgreSQL), Vitest + Testing Library (web), Playwright (browser smoke) |
| Tooling | npm workspaces, ESLint 9 (flat config), Prettier, GitHub Actions, Dependabot                                |
| Runtime | Docker (multi-stage images), nginx, Docker Compose                                                          |

## Architecture

```mermaid
flowchart LR
    user["Lifter<br/>(browser)"] -->|HTTPS| nginx["nginx<br/>static SPA + /api proxy"]
    nginx -->|/api| api["NestJS API<br/>auth · validation · progression · records · stats"]
    api -->|SQL| db[("PostgreSQL 16")]
    spa["React SPA<br/>TanStack Query"] -.runs in.-> user
```

The React app talks JSON to a NestJS API through one origin. The API is layered as
**controllers → services → pure domain logic** (`progression.logic`, `records.logic`,
`streak.logic`, `workout-state`), with TypeORM entities underneath and PostgreSQL constraints as the
last line of defence. Read the full [architecture document](docs/ARCHITECTURE.md) (C4 diagrams,
sequence and state diagrams, data flow) and the [architecture decision records](docs/adr/README.md).

## Quick start

### With Docker (one command)

```bash
docker compose up --build
```

Open **http://localhost:8080**. The API container runs migrations and loads demo data on start
(`SEED_DEMO=true` by default). API: http://localhost:3000/api.

### Local development

Prerequisites: Node.js 22+, npm 10+, PostgreSQL 16.

```bash
npm ci

# Database (adjust user/password to your setup)
psql -U postgres -c "CREATE ROLE repladder LOGIN PASSWORD 'repladder' CREATEDB;"
psql -U postgres -c "CREATE DATABASE repladder OWNER repladder;"
psql -U postgres -c "CREATE DATABASE repladder_test OWNER repladder;"   # for integration tests

cp apps/api/.env.example apps/api/.env
npm run db:migrate
npm run db:seed

npm run dev:api     # http://localhost:3000  (Swagger UI at /api/docs)
npm run dev:web     # http://localhost:5173  (proxies /api to :3000)
```

New to the app? Follow the [getting-started tutorial](docs/tutorials/getting-started.md).

## Demo accounts

| Email                | Password         | What you will see                                                                                               |
| -------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------- |
| `alex@repladder.dev` | `repladder-demo` | Push / Pull / Legs split, about eight weeks of history ending today, PRs, a weekly streak and a custom exercise |
| `sam@repladder.dev`  | `repladder-demo` | A beginner with one routine and no history (first-session suggestions)                                          |

Re-running the seed recreates only these two accounts.

## Configuration

API (`apps/api/.env`, or container environment):

| Variable            | Required | Default                                                        | Description                                                          |
| ------------------- | -------- | -------------------------------------------------------------- | -------------------------------------------------------------------- |
| `DATABASE_URL`      | yes      | –                                                              | PostgreSQL connection string.                                        |
| `JWT_SECRET`        | yes      | –                                                              | HMAC secret for access tokens; at least 32 characters in production. |
| `JWT_EXPIRES_IN`    | no       | `12h`                                                          | Token lifetime (`ms` syntax, e.g. `30m`, `7d`).                      |
| `PORT`              | no       | `3000`                                                         | HTTP port.                                                           |
| `NODE_ENV`          | no       | `development`                                                  | `production` disables Swagger UI and enforces the secret length.     |
| `CORS_ORIGINS`      | no       | `http://localhost:5173`                                        | Comma-separated allowed browser origins.                             |
| `AUTH_RATE_LIMIT`   | no       | `20`                                                           | Login/register requests per minute per client.                       |
| `SEED_DEMO`         | no       | `false` (`true` in Compose)                                    | Docker only: load demo data on container start.                      |
| `TEST_DATABASE_URL` | no       | `postgres://repladder:repladder@localhost:5432/repladder_test` | Database used by the integration tests (dropped and recreated).      |

Web (`apps/web/.env`, build time):

| Variable         | Default                 | Description                                                      |
| ---------------- | ----------------------- | ---------------------------------------------------------------- |
| `VITE_API_URL`   | `/api`                  | API base URL seen by the browser. Keep the default behind nginx. |
| `VITE_API_PROXY` | `http://localhost:3000` | Dev server only: where `/api` is proxied.                        |

## Scripts

Run from the repository root.

| Script                               | What it does                                                                                                                                       |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev:api`                    | API in watch mode.                                                                                                                                 |
| `npm run dev:web`                    | Vite dev server.                                                                                                                                   |
| `npm run db:migrate`                 | Apply pending migrations.                                                                                                                          |
| `npm run db:seed`                    | Load the exercise library and demo accounts.                                                                                                       |
| `npm run lint`                       | ESLint in both workspaces.                                                                                                                         |
| `npm run typecheck`                  | TypeScript checks in both workspaces.                                                                                                              |
| `npm run format` / `format:check`    | Prettier write / check.                                                                                                                            |
| `npm test`                           | All API (unit + integration) and web tests.                                                                                                        |
| `npm run build`                      | Production builds of API and web.                                                                                                                  |
| `npm run smoke`                      | Playwright browser smoke test + screenshots (API on :3000, web preview on :4173; run `npx playwright install chromium` once or set `CHROME_PATH`). |
| `npm run openapi:export -w apps/api` | Regenerate `docs/openapi.yaml` (after `npm run build -w apps/api`).                                                                                |

## Project structure

```text
repladder/
├── apps/
│   ├── api/                      NestJS API
│   │   ├── src/
│   │   │   ├── common/           auth guard, decorators, error filter, helpers
│   │   │   ├── config/           env validation
│   │   │   ├── database/         TypeORM options, migrations, seed
│   │   │   ├── modules/          auth, users, exercises, routines, workouts,
│   │   │   │                     progression, records, stats, health
│   │   │   └── scripts/          OpenAPI export
│   │   ├── test/                 integration tests (Supertest + PostgreSQL)
│   │   └── Dockerfile
│   └── web/                      React SPA
│       ├── src/
│       │   ├── api/              fetch client, types, query hooks
│       │   ├── auth/             auth context and route guards
│       │   ├── components/       SetRow, RestTimer, charts, layout, ui
│       │   ├── lib/              formatting, validation, query client
│       │   └── pages/            one file per screen
│       ├── nginx.conf
│       └── Dockerfile
├── docs/                         architecture, database, API, ADRs, guides, diagrams, screenshots
├── scripts/browser-smoke.mjs     Playwright end-to-end smoke test
├── docker-compose.yml
└── .github/                      CI workflow, Dependabot, issue and PR templates
```

## Testing

```bash
npm test                          # everything (needs PostgreSQL for the API suite)
npm run test:unit -w apps/api     # domain logic only, no database
npm run test:e2e -w apps/api      # HTTP + PostgreSQL integration tests
npm test -w apps/web              # components, pages, client, helpers
npm run smoke                     # real browser: register → routine → workout → PRs, no console errors
```

| Suite                                           | Tests | Covers                                                                                       |
| ----------------------------------------------- | ----: | -------------------------------------------------------------------------------------------- |
| API unit (Jest)                                 |    42 | Progression rules, e1RM and PR detection, time-zone weeks and streaks, workout state machine |
| API integration (Jest + Supertest + PostgreSQL) |    44 | Auth, validation, rate limiting, ownership, routines, full workout lifecycle, records, stats |
| Web (Vitest + Testing Library)                  |    34 | API client, set logging, charts, rest timer, login flow, routine form and validation         |
| Browser smoke (Playwright)                      |     1 | Registration through a finished workout, plus screenshot capture                             |

The integration suite drops and recreates the schema of `TEST_DATABASE_URL` from the migrations
on every run, so it never touches your development data.

## Deployment

The Compose stack is production-shaped: multi-stage images, a non-root API container, health checks,
migrations on start and nginx serving the SPA with an `/api` proxy. For a real host, set a strong
`JWT_SECRET`, change the database password, turn off `SEED_DEMO`, expose only the web container and
put TLS in front. Step by step: [docs/how-to/deploy.md](docs/how-to/deploy.md).

> **Verification note:** the Docker images could not be built in the environment that produced
> v0.1.0 because Docker Hub was unreachable there. The Compose file was validated with
> `docker compose config`, the API container's start-up sequence (migrations → seed → server) was run
> with production-only dependencies, and the CI workflow builds both images on every push.

## Roadmap

- [ ] Pound (lb) display with kg storage
- [ ] Alternative progression strategies per slot (linear, percentage-based, RPE-driven)
- [ ] Plate calculator and warm-up set generator
- [ ] Offline logging with a queued-mutation service worker (PWA)
- [ ] Generated TypeScript client from the OpenAPI spec
- [ ] Refresh tokens and "sign out everywhere"
- [ ] CSV import from other trackers and data export
- [ ] Bodyweight log and relative-strength charts

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow, commit
conventions and how to run the checks, and follow the [code of conduct](CODE_OF_CONDUCT.md).
Security issues: see [SECURITY.md](SECURITY.md). Release history: [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
