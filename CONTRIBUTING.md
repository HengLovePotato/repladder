# Contributing to RepLadder

Thanks for taking the time to help. This guide explains how to set up the project, what a good
change looks like and how it gets merged.

## Ground rules

- Be kind and constructive; the [code of conduct](CODE_OF_CONDUCT.md) applies everywhere.
- For anything larger than a small fix, open an issue first so we can agree on the approach.
- Security problems go through [SECURITY.md](SECURITY.md), never public issues.

## Set up

Follow [Local development](README.md#local-development) in the README. You need Node.js 22+ and
PostgreSQL 16, including the `repladder_test` database for the integration tests.

## Workflow

1. Fork and create a branch from `main`: `feat/plate-calculator`, `fix/streak-dst`.
2. Make your change with tests.
3. Run the same checks as CI:

   ```bash
   npm run format:check
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

4. If you changed an endpoint or DTO, regenerate the spec:
   `npm run build -w apps/api && npm run openapi:export -w apps/api`.
5. If you changed the schema, add a migration ([how-to](docs/how-to/add-a-migration.md)).
6. Update docs and add an entry under **Unreleased** in [CHANGELOG.md](CHANGELOG.md).
7. Open a pull request and fill in the template.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>(<optional scope>): <summary in the imperative, lower case>
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `build`, `ci`, `chore`.
Scopes used so far: `api`, `web`, `db`, `auth`, `workouts`, `routines`, `records`, `stats`, `seed`, `adr`.

Examples: `feat(workouts): add plate calculator to set rows`, `fix(stats): count weeks in the user's time zone`.

## Code guidelines

- **Business rules go in pure `*.logic.ts` modules** with unit tests; services orchestrate I/O and
  transactions; controllers only translate HTTP ([ADR 0003](docs/adr/0003-pure-domain-logic-in-service-layer.md)).
- Validate every input with a DTO; enforce invariants with database constraints too.
- Scope every query by the current user; other users' data must look like a `404`.
- In the web app, keep server state in TanStack Query and add accessible names to interactive
  elements (tests query by role and label).
- Prettier formats, ESLint lints; please do not disable rules without a comment explaining why.

## Architecture decisions

If your change alters a significant decision (framework, auth model, data model shape), add an ADR
in [`docs/adr`](docs/adr/README.md) in the same pull request.

## Releasing (maintainers)

1. Move **Unreleased** entries into a new version section in `CHANGELOG.md`.
2. Bump `version` in the root and workspace `package.json` files.
3. Commit `chore(release): x.y.z`, tag `vx.y.z` (annotated) and push with `--follow-tags`.
