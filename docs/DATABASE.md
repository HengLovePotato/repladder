# Database

RepLadder stores everything in one PostgreSQL 16 database. The schema is owned by TypeORM
migrations in [`apps/api/src/database/migrations`](../apps/api/src/database/migrations); the app
never uses `synchronize`. Business invariants are enforced twice: in the service layer (for
friendly error messages) and in the database (so no code path can break them).

## Entity-relationship diagram

```mermaid
erDiagram
    users ||--o{ exercises : "owns (custom)"
    users ||--o{ routines : owns
    users ||--o{ workouts : logs
    users ||--o{ personal_records : earns
    routines ||--|{ routine_exercises : contains
    exercises ||--o{ routine_exercises : "used in"
    routines |o--o{ workouts : "template for"
    workouts ||--o{ workout_exercises : contains
    exercises ||--o{ workout_exercises : "performed as"
    workout_exercises ||--o{ workout_sets : has
    workouts ||--o{ personal_records : "set in"
    exercises ||--o{ personal_records : "for"

    users {
        uuid id PK
        varchar email UK "lower-cased"
        varchar password_hash "bcrypt"
        varchar display_name
        smallint weekly_goal "1-14"
        varchar timezone "IANA"
        timestamptz created_at
        timestamptz updated_at
    }
    exercises {
        uuid id PK
        varchar name "unique per owner, case-insensitive"
        muscle_group muscle_group
        equipment equipment
        uuid owner_id FK "NULL = built-in"
        timestamptz created_at
    }
    routines {
        uuid id PK
        uuid owner_id FK
        varchar name "unique per owner, case-insensitive"
        text notes
        timestamptz created_at
        timestamptz updated_at
    }
    routine_exercises {
        uuid id PK
        uuid routine_id FK
        uuid exercise_id FK
        smallint position "unique per routine"
        smallint target_sets "1-10"
        smallint rep_min
        smallint rep_max "rep_min <= rep_max <= 50"
        numeric increment_kg "0-50"
        numeric start_weight_kg
        smallint rest_seconds "0-900"
    }
    workouts {
        uuid id PK
        uuid owner_id FK
        uuid routine_id FK "SET NULL on delete"
        varchar name
        workout_status status "one IN_PROGRESS per user"
        timestamptz started_at
        timestamptz finished_at "NULL iff IN_PROGRESS"
        text notes
    }
    workout_exercises {
        uuid id PK
        uuid workout_id FK
        uuid exercise_id FK
        smallint position
        smallint rep_min "snapshot"
        smallint rep_max "snapshot"
        numeric increment_kg "snapshot"
        smallint rest_seconds
        suggestion_reason suggestion_reason
        varchar suggestion_note
    }
    workout_sets {
        uuid id PK
        uuid workout_exercise_id FK
        smallint set_number "unique per exercise"
        smallint target_reps
        numeric target_weight_kg
        numeric weight_kg "0-1000"
        smallint reps "0-100"
        numeric rpe "1-10"
        boolean completed "needs weight and reps"
        timestamptz completed_at
    }
    personal_records {
        uuid id PK
        uuid owner_id FK
        uuid exercise_id FK
        uuid workout_id FK
        record_type type
        numeric value
        numeric previous_value
        numeric weight_kg
        smallint reps
        timestamptz achieved_at
    }
```

Rendered: [diagrams/erd.svg](diagrams/erd.svg)

## Tables

| Table               | Purpose                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `users`             | Accounts. Email stored lower-cased; bcrypt hash never selected by default. Weekly goal and IANA time zone drive streaks. |
| `exercises`         | Movement library. `owner_id IS NULL` = built-in (seeded, read-only); otherwise a user's custom exercise.                 |
| `routines`          | Workout templates owned by a user.                                                                                       |
| `routine_exercises` | Ordered slots of a routine with their progression rule: sets, rep range, increment, start weight, rest.                  |
| `workouts`          | Training sessions with a lifecycle (`IN_PROGRESS` → `COMPLETED` / `DISCARDED`).                                          |
| `workout_exercises` | Exercises inside a workout, with a **snapshot** of the routine rule and the suggestion that was made.                    |
| `workout_sets`      | Individual sets: target, actual weight × reps, optional RPE, completed flag.                                             |
| `personal_records`  | Append-only log of records beaten when a workout is completed (heaviest weight, est. 1RM, session volume).               |
| `migrations`        | TypeORM's bookkeeping table.                                                                                             |

### Enumerations

| Type                | Values                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `muscle_group`      | CHEST, BACK, SHOULDERS, BICEPS, TRICEPS, QUADS, HAMSTRINGS, GLUTES, CALVES, CORE, FULL_BODY |
| `equipment`         | BARBELL, DUMBBELL, MACHINE, CABLE, BODYWEIGHT, KETTLEBELL, OTHER                            |
| `workout_status`    | IN_PROGRESS, COMPLETED, DISCARDED                                                           |
| `suggestion_reason` | FIRST_SESSION, INCREASE, ADD_REPS, HOLD, DELOAD                                             |
| `record_type`       | MAX_WEIGHT, EST_1RM, SESSION_VOLUME                                                         |

### Column conventions

- Primary keys are `uuid` with `gen_random_uuid()` (built into PostgreSQL 13+).
- Timestamps are `timestamptz`; the API always returns ISO-8601 UTC.
- Weights are `numeric(6,2)` kg (`numeric(5,2)` for increments, `numeric(9,2)` for record values)
  to avoid binary floating-point drift. A TypeORM transformer converts them to JS numbers.
- Reps, set counts and rest are `smallint`.

## Constraints

| Name                                    | Table               | Rule                                                            | Why                                                          |
| --------------------------------------- | ------------------- | --------------------------------------------------------------- | ------------------------------------------------------------ |
| `UQ_…` on `email`                       | `users`             | unique                                                          | One account per email (stored lower-cased).                  |
| `CHK_users_weekly_goal`                 | `users`             | `weekly_goal BETWEEN 1 AND 14`                                  | Streak goal must be achievable and positive.                 |
| `UQ_exercises_owner_lower_name`         | `exercises`         | unique `(COALESCE(owner_id, nil-uuid), lower(name))`            | No duplicate names per owner; built-ins share one namespace. |
| `IDX_routines_owner_name`               | `routines`          | unique `(owner_id, lower(name))`                                | Routine names are unique per user, case-insensitively.       |
| `IDX_routine_exercises_position`        | `routine_exercises` | unique `(routine_id, position)`                                 | Stable ordering.                                             |
| `CHK_routine_exercises_sets`            | `routine_exercises` | `target_sets BETWEEN 1 AND 10`                                  |                                                              |
| `CHK_routine_exercises_reps`            | `routine_exercises` | `rep_min >= 1 AND rep_max >= rep_min AND rep_max <= 50`         | A valid rep range is required for progression.               |
| `CHK_routine_exercises_increment`       | `routine_exercises` | `increment_kg > 0 AND increment_kg <= 50`                       | A zero increment would never progress.                       |
| `CHK_routine_exercises_start`           | `routine_exercises` | `start_weight_kg BETWEEN 0 AND 1000`                            |                                                              |
| `CHK_routine_exercises_rest`            | `routine_exercises` | `rest_seconds BETWEEN 0 AND 900`                                |                                                              |
| `UQ_workouts_one_active_per_user`       | `workouts`          | **partial** unique `(owner_id) WHERE status = 'IN_PROGRESS'`    | At most one workout in progress, even under races.           |
| `CHK_workouts_finished_matches_status`  | `workouts`          | `(status = 'IN_PROGRESS') = (finished_at IS NULL)`              | Finished workouts always have a finish time and vice versa.  |
| `IDX_workout_exercises_position`        | `workout_exercises` | unique `(workout_id, position)`                                 |                                                              |
| `IDX_workout_sets_number`               | `workout_sets`      | unique `(workout_exercise_id, set_number)`                      |                                                              |
| `CHK_workout_sets_weight`               | `workout_sets`      | `weight_kg` NULL or 0–1000                                      |                                                              |
| `CHK_workout_sets_reps`                 | `workout_sets`      | `reps` NULL or 0–100                                            |                                                              |
| `CHK_workout_sets_rpe`                  | `workout_sets`      | `rpe` NULL or 1–10                                              |                                                              |
| `CHK_workout_sets_completed_has_values` | `workout_sets`      | `NOT completed OR (weight_kg IS NOT NULL AND reps IS NOT NULL)` | A ticked set always has data.                                |

### Foreign keys and delete behaviour

| From → To                                                                      | On delete                                    | Effect                                                                                                       |
| ------------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `*.owner_id` → `users`                                                         | CASCADE                                      | Deleting an account removes all of its data.                                                                 |
| `routine_exercises.routine_id` → `routines`                                    | CASCADE                                      | Slots go with their routine.                                                                                 |
| `workouts.routine_id` → `routines`                                             | SET NULL                                     | Deleting a routine keeps its history.                                                                        |
| `workout_exercises.workout_id`, `workout_sets.workout_exercise_id`             | CASCADE                                      | Sets go with their workout.                                                                                  |
| `routine_exercises.exercise_id`, `workout_exercises.exercise_id` → `exercises` | NO ACTION, **DEFERRABLE INITIALLY DEFERRED** | An exercise in use cannot be deleted, but the check runs at commit so an account delete can cascade cleanly. |
| `personal_records.*` → `users`, `exercises`, `workouts`                        | CASCADE                                      | Records disappear with the workout that set them.                                                            |

## Indexes

| Index                                 | Columns                                          | Serves                                             |
| ------------------------------------- | ------------------------------------------------ | -------------------------------------------------- |
| `IDX_workouts_owner_started`          | `workouts (owner_id, started_at)`                | History list, ordered newest first.                |
| `UQ_workouts_one_active_per_user`     | `workouts (owner_id)` partial                    | `GET /workouts/active` and the one-active rule.    |
| `IDX_workout_exercises_exercise`      | `workout_exercises (exercise_id)`                | Progression history and exercise progress queries. |
| `IDX_personal_records_owner_exercise` | `personal_records (owner_id, exercise_id, type)` | Bests per exercise.                                |
| `IDX_personal_records_owner_achieved` | `personal_records (owner_id, achieved_at)`       | "Recent PRs" on the dashboard.                     |
| Unique indexes listed above           |                                                  | Also serve lookups by owner + name / position.     |

The progression query uses a window function
(`row_number() OVER (PARTITION BY exercise_id ORDER BY finished_at DESC)`) to fetch the last two
completed sessions of several exercises in one round trip.

## Migrations

| Migration                        | What it does                                                                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1796504025936-InitialSchema`    | All tables, enums, checks, the partial unique index and the case-insensitive expression indexes.                                                              |
| `1796504643687-DeferExerciseFks` | Makes the exercise foreign keys deferrable. With `RESTRICT`, deleting a user failed because the cascade reached their custom exercises before their routines. |

Commands (from the repository root; `DATABASE_URL` comes from the environment or `apps/api/.env`):

```bash
npm run db:migrate -w apps/api                                   # apply pending migrations
npm run db:migrate:revert -w apps/api                            # roll back the latest one
npm run db:migration:generate -w apps/api -- src/database/migrations/AddSomething   # diff entities → new migration
```

In Docker the API entrypoint runs pending migrations before the server starts. See
[how-to/add-a-migration.md](how-to/add-a-migration.md) for the workflow.

## Seed data

`npm run db:seed -w apps/api` (or `SEED_DEMO=true` in Docker) upserts 30 built-in exercises and
recreates two demo accounts (password `repladder-demo`):

- **alex@repladder.dev**: Push / Pull / Legs routines, one custom exercise and about eight weeks of
  history ending today. The history is produced by calling the real services, so the
  suggestions, PRs and streak shown in the demo come from the same rules as real use.
- **sam@repladder.dev**: a new lifter with one beginner routine and no history.

The seed uses a fixed pseudo-random seed, so the same day produces the same data.
