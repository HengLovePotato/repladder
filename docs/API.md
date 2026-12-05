# API reference

The REST API is served under `/api`. The machine-readable contract is
[`openapi.yaml`](openapi.yaml) (OpenAPI 3.0), generated from the controllers and DTOs. While the API
runs outside production, interactive docs are at **http://localhost:3000/api/docs**.

Regenerate the spec after changing an endpoint or DTO (CI fails if it is stale):

```bash
npm run build -w apps/api && npm run openapi:export -w apps/api
```

## Conventions

| Topic        | Convention                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------- |
| Auth         | `Authorization: Bearer <accessToken>` on every route except `/api/health` and `/api/auth/*`. |
| Content type | JSON request and response bodies. Unknown body fields are rejected with `400`.               |
| IDs          | UUID v4. A malformed ID in a path returns `400`.                                             |
| Units        | Weights in **kg** (up to two decimals), rest in seconds, timestamps ISO-8601 UTC.            |
| Ownership    | Resources of other users behave as if they did not exist (`404`).                            |
| Pagination   | `limit` (1–100, default 20) and `offset`; responses include `total`.                         |
| Rate limit   | `/api/auth/*`: `AUTH_RATE_LIMIT` requests per minute per client, then `429`.                 |

### Error format

Every error has the same shape:

```json
{
  "statusCode": 409,
  "error": "CONFLICT",
  "message": "Finish or discard your current workout before starting another",
  "path": "/api/workouts",
  "timestamp": "2026-12-06T09:30:00.000Z"
}
```

`message` is an array of strings for validation errors (`400`).

| Status | Meaning in this API                                                                                                         |
| ------ | --------------------------------------------------------------------------------------------------------------------------- |
| 400    | Validation failed (DTO, rep range, unknown exercise, malformed ID).                                                         |
| 401    | Missing/invalid/expired token, or wrong email/password.                                                                     |
| 403    | Trying to change a built-in exercise.                                                                                       |
| 404    | Not found or not yours.                                                                                                     |
| 409    | Duplicate name/email, exercise still in use, illegal workout transition, edit of a finished workout, second active workout. |
| 422    | Completing a workout with no completed sets.                                                                                |
| 429    | Too many auth attempts.                                                                                                     |

## Endpoints

### Health and auth

| Method | Path                 | Description                                             | Success |
| ------ | -------------------- | ------------------------------------------------------- | ------- |
| GET    | `/api/health`        | Liveness + database connectivity.                       | 200     |
| POST   | `/api/auth/register` | `{email, password (8–72), displayName}` → token + user. | 201     |
| POST   | `/api/auth/login`    | `{email, password}` → token + user.                     | 200     |
| GET    | `/api/me`            | Current profile.                                        | 200     |
| PATCH  | `/api/me`            | `{displayName?, weeklyGoal? (1–14), timezone? (IANA)}`  | 200     |

### Exercises

| Method | Path                          | Description                                                |
| ------ | ----------------------------- | ---------------------------------------------------------- |
| GET    | `/api/exercises`              | Built-ins + own. Query: `search`, `muscleGroup`.           |
| GET    | `/api/exercises/:id`          | One exercise.                                              |
| GET    | `/api/exercises/:id/progress` | Bests and per-session history (top set, est. 1RM, volume). |
| POST   | `/api/exercises`              | Create custom `{name, muscleGroup, equipment}`.            |
| PATCH  | `/api/exercises/:id`          | Rename/re-tag a custom exercise.                           |
| DELETE | `/api/exercises/:id`          | Delete an unused custom exercise (`409` if used).          |

### Routines

| Method | Path                     | Description                                                                                                               |
| ------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/routines`          | All routines with exercises and `lastPerformedAt`.                                                                        |
| GET    | `/api/routines/:id`      | One routine.                                                                                                              |
| GET    | `/api/routines/:id/next` | Next-session plan: weight × reps, reason and note per exercise.                                                           |
| POST   | `/api/routines`          | Create `{name, notes?, exercises: [{exerciseId, targetSets, repMin, repMax, incrementKg, startWeightKg, restSeconds?}]}`. |
| PUT    | `/api/routines/:id`      | Replace name, notes and the full ordered exercise list.                                                                   |
| DELETE | `/api/routines/:id`      | Delete; past workouts keep their data (`routineId` becomes `null`).                                                       |

### Workouts

| Method | Path                                                  | Description                                                                |
| ------ | ----------------------------------------------------- | -------------------------------------------------------------------------- |
| GET    | `/api/workouts`                                       | History. Query: `status`, `limit`, `offset`. Hides discarded unless asked. |
| GET    | `/api/workouts/active`                                | `{workout}` in progress or `{workout: null}`.                              |
| GET    | `/api/workouts/:id`                                   | Full workout with exercises, sets, totals and records.                     |
| POST   | `/api/workouts`                                       | Start `{routineId}` (pre-filled) or `{name}` (freestyle).                  |
| PATCH  | `/api/workouts/:id`                                   | `{name?, notes?}`.                                                         |
| POST   | `/api/workouts/:id/complete`                          | `IN_PROGRESS → COMPLETED`; returns new PRs.                                |
| POST   | `/api/workouts/:id/discard`                           | `IN_PROGRESS → DISCARDED`.                                                 |
| DELETE | `/api/workouts/:id`                                   | Delete permanently (and the PRs it set).                                   |
| POST   | `/api/workouts/:id/exercises`                         | Add `{exerciseId, sets?}`; pre-filled from the last session.               |
| DELETE | `/api/workouts/:id/exercises/:workoutExerciseId`      | Remove an exercise and its sets.                                           |
| POST   | `/api/workouts/:id/exercises/:workoutExerciseId/sets` | Add a set (copies the previous one unless values given).                   |
| PATCH  | `/api/workouts/:id/sets/:setId`                       | `{weightKg?, reps?, rpe?, completed?}`.                                    |
| DELETE | `/api/workouts/:id/sets/:setId`                       | Remove a set.                                                              |

All edit endpoints return the full updated workout and answer `409` once the workout is finished.

### Records and stats

| Method | Path                       | Description                                                                      |
| ------ | -------------------------- | -------------------------------------------------------------------------------- |
| GET    | `/api/records`             | Recent personal records (`limit` 1–100, default 10).                             |
| GET    | `/api/stats/summary`       | `weeklyGoal`, `thisWeek`, `streakWeeks`, `currentWeekMet`, totals, 7-day volume. |
| GET    | `/api/stats/weekly-volume` | Per-week volume and per-muscle split for the last `weeks` (1–26, default 8).     |

## Example session

```bash
API=http://localhost:3000/api
TOKEN=$(curl -s -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"alex@repladder.dev","password":"repladder-demo"}' | jq -r .accessToken)

ROUTINE=$(curl -s $API/routines -H "Authorization: Bearer $TOKEN" | jq -r '.[] | select(.name=="Push") | .id')
curl -s $API/routines/$ROUTINE/next -H "Authorization: Bearer $TOKEN" | jq '.exercises[] | {name: .exercise.name, suggestion}'

WORKOUT=$(curl -s -X POST $API/workouts -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d "{\"routineId\":\"$ROUTINE\"}" | jq -r .id)
SET=$(curl -s $API/workouts/$WORKOUT -H "Authorization: Bearer $TOKEN" | jq -r '.exercises[0].sets[0].id')
curl -s -X PATCH $API/workouts/$WORKOUT/sets/$SET -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' -d '{"reps":8,"completed":true}' > /dev/null
curl -s -X POST $API/workouts/$WORKOUT/complete -H "Authorization: Bearer $TOKEN" | jq '{status, totals, records}'
```
