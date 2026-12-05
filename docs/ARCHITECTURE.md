# Architecture

This document explains how RepLadder is put together and why. It follows the
[C4 model](https://c4model.com/) from the outside in, then walks through the key flows and
the concerns that cut across the whole system. Rendered SVGs of every diagram are in
[`diagrams/`](diagrams/); the Mermaid sources there are the single source of truth.

## 1. Goals and constraints

| Goal                                            | What it means in practice                                                                                                  |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Tell the lifter exactly what to lift next**   | Every routine slot has a rep range and an increment; the API derives the next weight × reps from the last two sessions.    |
| **Logging must be fast and forgiving in a gym** | Sets are pre-filled, a single tap ticks a set off, the UI updates before the server answers and edits are never reordered. |
| **History is trustworthy**                      | Rules are snapshotted into each workout, completed workouts are read-only, and the database enforces the invariants.       |
| **Runs anywhere with one command**              | Three containers (web, API, PostgreSQL) via Docker Compose; migrations and demo data run on start.                         |
| **Easy to change safely**                       | Business rules live in small pure modules with unit tests; every endpoint has integration tests against real PostgreSQL.   |

Constraints: a single self-hosted deployment, one user per account (no sharing or coaching yet),
metric units (kg) only, and a browser as the only client.

## 2. System context (C4 level 1)

```mermaid
flowchart TB
    lifter["<b>Lifter</b><br/>[Person]<br/>Trains 2–6 times a week and<br/>wants to know what to lift next"]
    operator["<b>Operator</b><br/>[Person]<br/>Self-hosts the app with<br/>Docker Compose"]
    repladder["<b>RepLadder</b><br/>[Software System]<br/>Plans each session with double progression,<br/>logs sets, detects PRs, tracks streaks"]
    gha["<b>GitHub Actions</b><br/>[External System]<br/>Lint, test, build and<br/>image checks on every push"]

    lifter -- "Plans and logs workouts<br/>[HTTPS, browser]" --> repladder
    operator -- "Deploys, configures, migrates<br/>[docker compose, env vars]" --> repladder
    gha -. "Verifies every change<br/>[CI]" .-> repladder

    classDef person fill:#1c1917,stroke:#1c1917,color:#fafaf9
    classDef system fill:#ea580c,stroke:#c2410c,color:#ffffff
    classDef external fill:#a8a29e,stroke:#78716c,color:#1c1917
    class lifter,operator person
    class repladder system
    class gha external
```

RepLadder has no runtime dependencies on third-party services: no email provider, no
analytics, no CDN. Everything a lifter enters stays in the operator's PostgreSQL database.

## 3. Containers (C4 level 2)

```mermaid
flowchart TB
    lifter["<b>Lifter</b><br/>[Person]"]

    subgraph boundary["RepLadder [Software System]"]
        direction TB
        spa["<b>Web App</b><br/>[Container: React 19, Vite, TanStack Query]<br/>Screens for planning, logging and progress;<br/>runs in the browser"]
        nginx["<b>Web Server</b><br/>[Container: nginx]<br/>Serves the static bundle and<br/>proxies /api to the API"]
        api["<b>API</b><br/>[Container: NestJS 11, TypeORM]<br/>REST + OpenAPI; auth, validation,<br/>progression, records, stats"]
        db[("<b>Database</b><br/>[Container: PostgreSQL 16]<br/>Users, routines, workouts, sets, PRs;<br/>constraints enforce invariants")]
    end

    lifter -- "Uses [HTTPS]" --> spa
    lifter -- "Loads app [HTTPS]" --> nginx
    nginx -- "Delivers bundle" --> spa
    spa -- "JSON over /api, Bearer JWT" --> nginx
    nginx -- "Proxies [HTTP]" --> api
    api -- "Reads/writes [SQL, TCP 5432]" --> db

    classDef person fill:#1c1917,stroke:#1c1917,color:#fafaf9
    classDef container fill:#ea580c,stroke:#c2410c,color:#ffffff
    classDef store fill:#0369a1,stroke:#075985,color:#ffffff
    class lifter person
    class spa,nginx,api container
    class db store
    style boundary fill:#fafaf9,stroke:#78716c,stroke-dasharray:5 5
```

| Container  | Technology                                                 | Responsibility                                                                           |
| ---------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Web App    | React 19, React Router 7, TanStack Query 5, Tailwind CSS 4 | All UI. Holds no business rules beyond input checks that mirror the API's.               |
| Web Server | nginx 1.27                                                 | Serves the hashed bundle, SPA fallback, proxies `/api/*` so the browser sees one origin. |
| API        | NestJS 11, TypeORM 0.3, class-validator                    | Authentication, validation, authorisation, business rules, persistence.                  |
| Database   | PostgreSQL 16                                              | Durable state plus constraints (checks, partial unique index, foreign keys).             |

In development the Vite dev server plays nginx's role (it proxies `/api` to `localhost:3000`).

## 4. API components (C4 level 3)

```mermaid
flowchart TB
    spa["Web App<br/>[Container]"]

    subgraph apiBoundary["API [Container: NestJS]"]
        direction TB
        pipeline["<b>HTTP pipeline</b><br/>helmet, CORS, ValidationPipe,<br/>AllExceptionsFilter"]
        guard["<b>JwtAuthGuard</b><br/>global; @Public() opt-out"]
        throttle["<b>ThrottlerGuard</b><br/>auth routes only"]

        subgraph controllers["Controllers"]
            authC["AuthController"]
            meC["MeController"]
            exC["ExercisesController"]
            rtC["RoutinesController"]
            woC["WorkoutsController"]
            recC["RecordsController"]
            stC["StatsController"]
        end

        subgraph services["Services"]
            authS["AuthService<br/>bcrypt, JWT"]
            exS["ExercisesService"]
            rtS["RoutinesService"]
            woS["WorkoutsService<br/>lifecycle, transactions"]
            progS["ProgressionService"]
            recS["RecordsService"]
            stS["StatsService"]
        end

        subgraph logic["Pure domain logic (unit-tested)"]
            progL["progression.logic<br/>double progression"]
            recL["records.logic<br/>Epley e1RM, PR detection"]
            streakL["streak.logic<br/>time-zone weeks"]
            stateL["workout-state<br/>state machine"]
        end

        orm["TypeORM entities<br/>+ repositories"]
    end

    db[("PostgreSQL")]

    spa --> pipeline --> guard --> controllers
    authC --> throttle
    authC --> authS
    meC --> authS
    exC --> exS
    rtC --> rtS
    woC --> woS
    recC --> recS
    stC --> stS
    rtS --> progS
    woS --> progS
    woS --> recS
    woS --> stateL
    progS --> progL
    recS --> recL
    exS --> recL
    stS --> streakL
    services --> orm --> db

    classDef box fill:#ffedd5,stroke:#ea580c,color:#1c1917
    classDef pure fill:#dcfce7,stroke:#15803d,color:#14532d
    class pipeline,guard,throttle,authC,meC,exC,rtC,woC,recC,stC,authS,exS,rtS,woS,progS,recS,stS,orm box
    class progL,recL,streakL,stateL pure
```

The rule of thumb: **controllers translate HTTP, services orchestrate I/O and transactions,
`*.logic.ts` files decide.** The four green modules import nothing from NestJS or TypeORM
(other than an exception type), so they are tested with plain inputs and outputs. See
[ADR 0003](adr/0003-pure-domain-logic-in-service-layer.md).

Source layout (`apps/api/src`):

```text
app.module.ts / app.setup.ts   module graph; HTTP pipeline shared by server, tests and spec export
config/                        env parsing and validation (fails fast at boot)
common/                        guard, decorators, exception filter, numeric/time-zone helpers
database/                      TypeORM options, data source for the CLI, migrations, seed
modules/<feature>/             entity, DTOs, service, controller (+ *.logic.ts and specs)
scripts/export-openapi.ts      writes docs/openapi.yaml without a database
```

## 5. Frontend structure

```text
apps/web/src
├── api/          fetch client (ApiError, token store), DTO types, TanStack Query hooks
├── auth/         AuthProvider (token + /me), ProtectedRoute / GuestRoute
├── components/   Layout, SetRow, RestTimer, charts (SVG), badges, ExercisePicker, ui primitives
├── lib/          formatting, routine-draft validation, QueryClient factory
├── pages/        one file per screen (Dashboard, Routines, RoutineEditor, Workout, History, Exercises, Settings, Auth)
└── test/         Vitest setup and render helpers
```

- **Server state lives in TanStack Query.** Every in-workout mutation returns the full
  workout, which replaces the cached copy; there is no client-side copy of business rules.
- **Workout edits share one mutation scope** (`workout-<id>`), so they run strictly in order and
  a slow response can never overwrite a newer one. `SetRow` shows the tapped state immediately
  (local optimistic state) and adopts server values only when they actually change.
- **Charts are hand-written SVG** (`WeeklyVolumeChart`, `LineChart`, `ProgressRing`), keeping the
  bundle small and the visuals testable in jsdom.
- **Routing**: `GuestRoute` wraps `/login` and `/register` and performs the post-login redirect;
  `ProtectedRoute` wraps everything else inside `Layout` (top nav on desktop, tab bar on phones).

## 6. Key flows

### 6.1 Authentication

```mermaid
sequenceDiagram
    autonumber
    actor L as Lifter
    participant W as Web App
    participant A as API (AuthController)
    participant S as AuthService
    participant DB as PostgreSQL

    L->>W: Enter email + password
    W->>W: Client-side checks (email shape, length)
    W->>A: POST /api/auth/login {email, password}
    A->>A: ThrottlerGuard (AUTH_RATE_LIMIT per minute)
    A->>A: ValidationPipe (whitelist DTO)
    A->>S: login(dto)
    S->>DB: SELECT user + password_hash WHERE email = lower(email)
    DB-->>S: user or nothing
    S->>S: bcrypt.compare (dummy hash if no user)
    alt valid
        S->>S: sign JWT {sub, email} (JWT_EXPIRES_IN)
        S-->>A: {accessToken, user}
        A-->>W: 200 OK
        W->>W: store token, cache user, GuestRoute redirects to "/"
    else invalid
        A-->>W: 401 "Invalid email or password"
        W-->>L: Show error
    end

    Note over W,A: Every later request
    W->>A: GET /api/... Authorization: Bearer JWT
    A->>A: JwtAuthGuard verifies signature + expiry
    alt token expired
        A-->>W: 401
        W->>W: clear token, back to /login
    end
```

### 6.2 Planning, logging and completing a workout (core flow)

```mermaid
sequenceDiagram
    autonumber
    actor L as Lifter
    participant W as Web App
    participant WS as WorkoutsService
    participant PS as ProgressionService
    participant RS as RecordsService
    participant DB as PostgreSQL

    L->>W: Start "Push"
    W->>WS: POST /api/workouts {routineId}
    WS->>DB: any IN_PROGRESS workout? (also a partial unique index)
    WS->>DB: BEGIN, load routine slots
    WS->>PS: suggestMany(slots)
    PS->>DB: last 2 completed sessions per exercise (window function)
    PS->>PS: suggestNext(rule, history) picks INCREASE, ADD_REPS, HOLD or DELOAD
    PS-->>WS: weight, reps, reason, note per slot
    WS->>DB: INSERT workout, workout_exercises (rule snapshot), pre-filled sets, COMMIT
    WS-->>W: 201 workout

    loop each set
        L->>W: Edit weight/reps, tap ✓
        W->>W: show tick immediately, start rest timer
        W->>WS: PATCH /api/workouts/:id/sets/:setId (queued per workout)
        WS->>WS: assertEditable(status)
        WS->>DB: UPDATE workout_sets
        WS-->>W: 200 full workout
    end

    L->>W: Finish workout
    W->>WS: POST /api/workouts/:id/complete
    WS->>DB: BEGIN, SELECT … FOR UPDATE
    WS->>WS: assertTransition(IN_PROGRESS → COMPLETED), ≥1 completed set
    WS->>DB: delete unticked sets and empty exercises, set COMPLETED + finished_at
    WS->>RS: recordWorkout(sets by exercise)
    RS->>DB: previous bests (max weight, e1RM, session volume)
    RS->>RS: detectRecords(sets, bests)
    RS->>DB: INSERT personal_records, COMMIT
    WS-->>W: 200 workout + new records
    W-->>L: Summary with PRs, stats and plans refreshed
```

### 6.3 Workout lifecycle (state machine)

```mermaid
stateDiagram-v2
    direction LR
    [*] --> IN_PROGRESS: POST /workouts<br/>(from routine or freestyle)

    state IN_PROGRESS {
        direction LR
        [*] --> Logging
        Logging --> Logging: edit / tick / add / remove sets and exercises
    }

    IN_PROGRESS --> COMPLETED: POST /complete<br/>[at least one completed set]<br/>/ drop unticked sets, record PRs
    IN_PROGRESS --> DISCARDED: POST /discard
    COMPLETED --> [*]: DELETE (removes its PRs)
    DISCARDED --> [*]: DELETE

    note right of IN_PROGRESS
        At most one per user
        (partial unique index).
        finished_at IS NULL.
    end note
    note right of COMPLETED
        Read-only. Counts toward
        history, progression,
        PRs and streaks.
    end note
```

The transitions are defined once in `workout-state.ts` and enforced in three layers: the service
(`assertTransition` / `assertEditable` → `409`), a row lock during completion, and the database
(`CHK_workouts_finished_matches_status`, `UQ_workouts_one_active_per_user`).

### 6.4 Progression rules

```mermaid
flowchart TD
    start(["Next session for one routine slot"]) --> hist{"Any completed<br/>session of this exercise?"}
    hist -- no --> first["<b>FIRST_SESSION</b><br/>start weight × rep_min"]
    hist -- yes --> work["Working weight = heaviest weight last time<br/>working sets = sets at that weight"]
    work --> top{"≥ target sets and<br/>every set ≥ rep_max?"}
    top -- yes --> inc["<b>INCREASE</b><br/>weight + increment, reps = rep_min"]
    top -- no --> miss{"Missed? (too few sets<br/>or any set &lt; rep_min)"}
    miss -- no --> reps["<b>ADD_REPS</b><br/>same weight,<br/>reps = min(rep_max, weakest set + 1)"]
    miss -- yes --> twice{"Session before also missed<br/>at the same weight?"}
    twice -- yes --> deload["<b>DELOAD</b><br/>floor(weight × 0.9) to the increment,<br/>reps = rep_min"]
    twice -- no --> hold["<b>HOLD</b><br/>repeat weight, reps = rep_min"]

    classDef good fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef info fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    classDef warn fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef bad fill:#ffe4e6,stroke:#be123c,color:#881337
    class inc good
    class reps,first info
    class hold warn
    class deload bad
```

The reasoning behind these rules is in [explanation/progression.md](explanation/progression.md).

## 7. Data flow

### Level 0

```mermaid
flowchart LR
    lifter["Lifter<br/>(external entity)"]
    operator["Operator<br/>(external entity)"]
    system(("0<br/>RepLadder"))

    lifter -- "credentials, routines,<br/>logged sets, settings" --> system
    system -- "access token, next-session plan,<br/>workout summaries, PRs, stats" --> lifter
    operator -- "configuration (env vars),<br/>migrations, demo seed" --> system
    system -- "health status, logs" --> operator

    classDef ext fill:#f5f5f4,stroke:#57534e,color:#1c1917
    classDef proc fill:#ffedd5,stroke:#ea580c,color:#1c1917
    class lifter,operator ext
    class system proc
```

### Level 1

```mermaid
flowchart LR
    lifter["Lifter<br/>(external entity)"]

    p1(("1<br/>Authenticate"))
    p2(("2<br/>Manage routines<br/>& exercises"))
    p3(("3<br/>Plan next session<br/>(double progression)"))
    p4(("4<br/>Log workout"))
    p5(("5<br/>Detect personal<br/>records"))
    p6(("6<br/>Compute stats<br/>& streaks"))

    d1[("D1 users")]
    d2[("D2 exercises")]
    d3[("D3 routines +<br/>routine_exercises")]
    d4[("D4 workouts +<br/>workout_exercises + sets")]
    d5[("D5 personal_records")]

    lifter <-- "credentials / JWT" --> p1
    p1 <-- "user, bcrypt hash" --> d1

    lifter -- "routine definition" --> p2
    p2 <--> d2
    p2 <--> d3

    lifter -- "start routine" --> p3
    d3 -- "rep range, increment" --> p3
    d4 -- "last 2 completed sessions" --> p3
    p3 -- "pre-filled sets + reason" --> p4

    lifter -- "weight, reps, RPE, tick" --> p4
    p4 <-- "sets" --> d4
    p4 -- "completed workout" --> p5
    d4 -- "previous bests" --> p5
    p5 -- "new records" --> d5
    p5 -- "PRs in summary" --> lifter

    d1 -- "weekly goal, time zone" --> p6
    d4 -- "completed sets" --> p6
    p6 -- "streak, weekly volume" --> lifter

    classDef ext fill:#f5f5f4,stroke:#57534e,color:#1c1917
    classDef proc fill:#ffedd5,stroke:#ea580c,color:#1c1917
    classDef store fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    class lifter ext
    class p1,p2,p3,p4,p5,p6 proc
    class d1,d2,d3,d4,d5 store
```

Only **completed sets of completed workouts** feed processes 3, 5 and 6. In-progress and
discarded workouts never influence suggestions, records or streaks.

## 8. Cross-cutting concerns

| Concern           | Approach                                                                                                                                                                                                                                             |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication    | Stateless JWT (HS256) in `Authorization: Bearer`. Global `JwtAuthGuard`; routes opt out with `@Public()`. bcrypt (10 rounds); a dummy hash is compared for unknown emails to even out timing. See [ADR 0002](adr/0002-stateless-jwt-bearer-auth.md). |
| Authorisation     | Every query is scoped by `owner_id`. Another user's resource answers `404`, never `403`, so IDs cannot be probed. Built-in exercises are readable by all and writable by none (`403`).                                                               |
| Validation        | DTO classes with class-validator, `whitelist` + `forbidNonWhitelisted` (unknown fields → `400`). Cross-field rules (rep range, exercise visibility) in services. The DB repeats key rules as `CHECK`s.                                               |
| Errors            | `AllExceptionsFilter` returns `{statusCode, error, message, path, timestamp}` for everything, maps PostgreSQL codes (`23505` → 409, `23503` → 409, `23514`/`22P02` → 400) and never leaks SQL or stacks.                                             |
| Rate limiting     | `@nestjs/throttler` on `/api/auth/*` (`AUTH_RATE_LIMIT` requests / minute / client, in memory).                                                                                                                                                      |
| HTTP hardening    | helmet headers, explicit CORS allow-list (`CORS_ORIGINS`), nginx adds `nosniff` and a referrer policy.                                                                                                                                               |
| Concurrency       | One active workout per user (service check + partial unique index), `SELECT … FOR UPDATE` while completing, serialised client mutations per workout.                                                                                                 |
| Time zones        | Each user has an IANA zone; weeks are Monday-based in that zone. Date arithmetic is done on `YYYY-MM-DD` keys so DST shifts cannot skip a day.                                                                                                       |
| Numbers           | Weights are `numeric(6,2)` in PostgreSQL and converted to JS numbers by a TypeORM transformer; arithmetic is rounded to two decimals.                                                                                                                |
| Configuration     | `loadConfig()` validates env vars at boot and refuses to start with a missing/short secret. `.env` files are loaded in development only if present; real env always wins.                                                                            |
| API documentation | OpenAPI 3 generated from controllers and DTOs by the Swagger CLI plugin; served at `/api/docs` outside production and exported to [`openapi.yaml`](openapi.yaml). CI fails if it drifts.                                                             |
| Observability     | Nest logger for boot/errors, `/api/health` reports DB connectivity, Docker health checks on all three containers.                                                                                                                                    |

## 9. Deployment

```mermaid
flowchart LR
    browser["Browser<br/>(desktop or phone)"]

    subgraph host["Docker host (docker compose, project 'repladder')"]
        direction LR
        subgraph webc["web — nginx:1.27-alpine"]
            nginx["nginx :80<br/>static bundle + /api proxy<br/>healthcheck /healthz"]
        end
        subgraph apic["api — node:22-alpine (user node)"]
            entry["entrypoint:<br/>migration:run → (SEED_DEMO) seed → node dist/main.js"]
            nest["NestJS :3000<br/>healthcheck /api/health"]
            entry --> nest
        end
        subgraph dbc["db — postgres:16-alpine"]
            pg[("PostgreSQL :5432<br/>pg_isready healthcheck")]
        end
        vol[("volume: db-data")]
    end

    browser -- "http://localhost:8080" --> nginx
    nginx -- "http://api:3000" --> nest
    nest -- "postgres://db:5432" --> pg
    pg --- vol
    browser -. "optional direct API :3000" .-> nest

    classDef c fill:#ffedd5,stroke:#ea580c,color:#1c1917
    classDef s fill:#e0f2fe,stroke:#0369a1,color:#0c4a6e
    class nginx,entry,nest c
    class pg,vol s
```

Both images are multi-stage builds from the repository root (npm workspaces share one lockfile).
The API image contains only production dependencies and runs as the unprivileged `node` user.
See [how-to/deploy.md](how-to/deploy.md) for production settings.

## 10. Known limitations

- **Kilograms only.** Pounds are a display concern on the roadmap; storage would stay in kg.
- **Tokens live in `localStorage`** and are valid until expiry; there is no refresh token,
  server-side revocation or "log out everywhere". A successful XSS could read the token. The
  trade-off is recorded in [ADR 0002](adr/0002-stateless-jwt-bearer-auth.md).
- **No password reset or email verification** (no email provider by design).
- **Rate limiting is in memory**, so it is per API instance; a multi-instance deployment needs a
  shared store (e.g. Redis) for the throttler.
- **Records are an append-only log.** Deleting an old workout removes the PRs it set, but later
  PRs that were measured against it are not recomputed.
- **Streaks look back 104 weeks.** A longer streak is reported as 104.
- **Progression is double progression only.** Percentage-based programmes, RPE-driven load
  selection and per-set rep schemes (pyramids, back-off sets) are not modelled.
- **Not offline-capable.** Logging needs a connection; a service worker with a mutation queue is on
  the roadmap.
- **Docker images were not built in the environment that produced v0.1.0** (Docker Hub was not
  reachable there). The Compose file was validated with `docker compose config`, the container
  start-up sequence was exercised with production-only dependencies, and CI builds both images.
