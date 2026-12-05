# How progression works

RepLadder's core promise is that you never have to decide what to load on the bar. This page
explains the rules behind the suggestion, why they were chosen and where they stop.

## Double progression in one paragraph

Each exercise in a routine has a **rep range** (say 6–10) and an **increment** (say 2.5 kg). You
keep the same weight and try to add reps from session to session. When every working set reaches
the top of the range, the next session adds the increment and you start again at the bottom of the
range. Reps are the first rung of the ladder, weight is the second. That is where the name comes
from.

The approach is common in strength training because it is simple, self-regulating and works for
barbell, dumbbell, machine and cable exercises alike, as long as you choose a sensible increment.

## The rules RepLadder applies

The suggestion for one routine slot is computed from the **last two completed sessions of that
exercise**, regardless of which routine they were in. Only ticked sets count.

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

| Reason          | When                                                        | Example (3 × 6–10, +2.5 kg)                                       |
| --------------- | ----------------------------------------------------------- | ----------------------------------------------------------------- |
| `FIRST_SESSION` | No history for this exercise.                               | start 60 kg → **3 × 6 @ 60 kg**                                   |
| `INCREASE`      | All target sets at the working weight reached the top.      | last 60 × 10, 10, 11 → **3 × 6 @ 62.5 kg**                        |
| `ADD_REPS`      | No miss, but not every set at the top yet.                  | last 60 × 9, 8, 7 → **3 × 8 @ 60 kg**                             |
| `HOLD`          | One missed session (a set below the range or too few sets). | last 60 × 6, 5, 4 → **3 × 6 @ 60 kg**                             |
| `DELOAD`        | Two missed sessions in a row at the same weight.            | 60 kg missed twice → **3 × 6 @ 52.5 kg** (54 rounded down to 2.5) |

Details that matter:

- **Warm-ups are ignored.** The working weight is the heaviest weight used; lighter sets do not
  count towards "every set reached the top".
- **The target is the weakest set + 1**, never above the range. Asking for +1 on every set is a
  realistic next step; asking for the top of the range immediately is not.
- **Deloads round down to the plate increment**, so the suggestion is always loadable.
- **Rules are snapshotted.** When you start a workout, its rep range and increment are copied into
  the workout. Editing the routine later never rewrites history.
- Every suggestion carries a **plain-language note** ("All sets hit 10 reps last time. Add 2.5 kg.")
  so the lifter knows why.

The implementation is a pure function, `suggestNext(rule, history)` in
`apps/api/src/modules/progression/progression.logic.ts`, with unit tests covering each branch.

## Personal records

When a workout is completed, RepLadder compares each exercise against **all earlier completed
workouts** and logs a record for each of:

- **Heaviest weight** lifted for at least one rep,
- **Estimated one-rep max** using the Epley formula `weight × (1 + reps / 30)` for sets of 1–12
  reps (higher-rep estimates are too unreliable to celebrate),
- **Session volume**: total weight × reps for that exercise in the workout.

A first-ever session only sets the baseline, so a new user is not flooded with "records" on day one.
Ties are not records.

## Streaks

A week counts when you complete at least your **weekly goal** of workouts in it, with weeks starting
on Monday in **your** time zone. The streak is the number of consecutive counting weeks. The running
week never breaks a streak; it only adds to it once the goal is met.

## Limits of the model

Double progression is deliberately simple. It does not model percentage programmes (5/3/1),
RPE-based autoregulation, top-set/back-off schemes or periodisation blocks. These are on the
[roadmap](../../README.md#roadmap) as alternative progression strategies per routine slot.
