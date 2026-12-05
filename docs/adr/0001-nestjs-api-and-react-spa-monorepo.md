# 0001. Monorepo with a NestJS API and a React SPA

- Status: accepted
- Date: 2026-12-06

## Context and problem statement

RepLadder needs a web UI that feels like an app in the gym (fast taps, rest timer, no full page
loads) and an API with real business rules, transactions and a relational schema. It should be easy
to run locally, test in CI and self-host. How should the code be split and which frameworks should
it use?

## Decision drivers

- One language (TypeScript) end to end so types and validation rules can mirror each other.
- Clear separation between UI and business rules, so the API could later serve a mobile app.
- First-class dependency injection, validation and OpenAPI generation on the server.
- A single `git clone` + `npm ci` for contributors.

## Considered options

1. **NestJS API + React (Vite) SPA in one npm-workspaces repository**
2. Next.js (App Router) full stack with route handlers and server actions
3. SvelteKit full stack

## Decision outcome

Chosen option: **1**, because it gives the cleanest boundary between UI and domain logic, NestJS
provides guards, pipes and the Swagger plugin out of the box, and a static SPA is trivial to serve
from nginx. npm workspaces keep one lockfile and one install.

### Consequences

- Good: the API is a standalone, documented REST service (`docs/openapi.yaml`) usable by other clients.
- Good: the web app builds to static files; no Node server is needed in front of the browser.
- Good: each side has its own fast test runner (Jest for the API, Vitest for the web).
- Bad: response types are duplicated in `apps/web/src/api/types.ts`; a generated client from the
  OpenAPI spec is on the roadmap.
- Bad: two dev servers to run locally (`dev:api`, `dev:web`).

## Pros and cons of the options

### NestJS + React SPA

- Good, because modules, DI and decorators make cross-cutting concerns (auth guard, validation, errors) one-liners.
- Good, because the API is reusable and testable without a browser.
- Bad, because there is more boilerplate than a full-stack framework.

### Next.js full stack

- Good, because one deployable and server rendering.
- Bad, because business logic tends to spread across server components and actions; a mobile client would need a separate API anyway.

### SvelteKit full stack

- Good, because very little code for forms and loading.
- Bad, because the same coupling concern as Next.js, and a smaller ecosystem for the API side (validation, OpenAPI).
