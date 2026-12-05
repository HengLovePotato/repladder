# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-06

### Added

- Account registration and sign-in with bcrypt-hashed passwords, JWT bearer tokens and
  rate-limited auth endpoints; profile with weekly goal and IANA time zone.
- Exercise library with 30 built-in exercises, search and muscle filters, and custom exercises.
- Routines with ordered exercises, rep ranges, increments, start weights and rest times.
- Next-session planning with double progression (first session, add reps, add weight, hold,
  deload), including a plain-language reason for every suggestion.
- Workouts started from a routine (pre-filled sets) or freestyle; set logging with weight, reps,
  RPE and completion; adding and removing sets and exercises; notes; complete, discard and delete.
- Workout state machine (`IN_PROGRESS` → `COMPLETED` / `DISCARDED`) enforced in the service layer
  and the database, with at most one workout in progress per user.
- Personal records on completion: heaviest weight, estimated 1RM (Epley) and session volume.
- Stats: weekly goal progress, week streaks in the user's time zone, 7-day volume and weekly
  volume by muscle group.
- Per-exercise progress with charts of estimated 1RM, top set weight and volume.
- Responsive React web app with dashboard, routines, routine editor, live workout logger with
  rest timer, history, exercises and settings.
- OpenAPI 3 specification with Swagger UI in development and an offline export script.
- TypeORM migrations with check constraints, partial and expression unique indexes.
- Deterministic seed with two demo accounts and about eight weeks of realistic history.
- Docker images for API and web, Docker Compose stack with health checks.
- Tests: API unit and PostgreSQL integration suites, web component tests, Playwright browser
  smoke test that also captures the README screenshots.
- GitHub Actions CI, Dependabot, issue and pull request templates.
- Documentation: README, architecture (C4, sequence, state, data-flow and deployment diagrams),
  database, API, tutorial, how-to guides, explanation of the progression rules and four ADRs.

### Fixed

- Deleting a user no longer fails when they own custom exercises used in their routines
  (exercise foreign keys are now deferrable).
- Signing in no longer races between the login page's redirect and the guest route.
- Ticking several sets quickly no longer loses taps: workout edits run in order and the tick
  shows immediately.

[Unreleased]: https://github.com/YOUR-USERNAME/repladder/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/YOUR-USERNAME/repladder/releases/tag/v0.1.0
