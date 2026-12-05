# 0003. Keep business rules in pure functions behind the service layer

- Status: accepted
- Date: 2026-12-06

## Context and problem statement

The value of RepLadder is in a few rules: what to lift next (double progression), what counts as a
personal record, how streaks are counted across time zones, and which workout transitions are legal.
These rules will be tuned often. Where should they live so they are easy to read, test and change
without touching HTTP or SQL?

## Decision drivers

- Fast, exhaustive tests for every rule branch, without a database.
- Controllers that only translate HTTP, and services that only orchestrate I/O and transactions.
- One place to read each rule.

## Considered options

1. **Pure `*.logic.ts` modules called by services**
2. Rules inside the NestJS services next to the repository calls
3. Rules in the database (SQL functions, triggers)

## Decision outcome

Chosen option: **1**. The modules are:

| Module                 | Rule                                                              |
| ---------------------- | ----------------------------------------------------------------- |
| `progression.logic.ts` | `suggestNext(rule, history)`: INCREASE / ADD_REPS / HOLD / DELOAD |
| `records.logic.ts`     | Epley e1RM, session summary, `detectRecords(sets, bests)`         |
| `streak.logic.ts`      | Monday-based weeks in an IANA zone, `computeStreak(...)`          |
| `workout-state.ts`     | The workout state machine and its guards                          |

Services load data (e.g. the last two sessions via one window-function query), call the logic and
persist the result in a transaction. The database still enforces invariants as constraints, but it
does not decide.

### Consequences

- Good: the unit suite exercises every rule branch in seconds, with no database.
- Good: the seed script and the HTTP API use exactly the same rules, so the demo data is realistic.
- Good: integration tests can focus on wiring, authorisation and persistence.
- Bad: a rule change sometimes touches both the logic and the query that feeds it (e.g. history depth).

## Pros and cons of the options

### Pure logic modules

- Good, because they are deterministic and framework-free.
- Bad, because there is one more file per feature.

### Rules inside services

- Good, because less indirection.
- Bad, because tests then need repository mocks or a database for every branch.

### Rules in SQL

- Good, because data never leaves the database.
- Bad, because the rules become hard to read, test and evolve, and are invisible to the TypeScript types.
