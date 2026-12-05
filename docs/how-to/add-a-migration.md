# How to add a database migration

Schema changes always go through a TypeORM migration; `synchronize` is never enabled.

1. **Change the entity** in `apps/api/src/modules/<feature>/<name>.entity.ts`. Express rules as
   database constraints where you can (`@Check`, unique `@Index`, `nullable: false`).

2. **Make sure your local database is up to date**:

   ```bash
   npm run db:migrate -w apps/api
   ```

3. **Generate the migration** from the difference between entities and the database:

   ```bash
   npm run db:migration:generate -w apps/api -- src/database/migrations/AddBodyweightLog
   ```

4. **Read the generated SQL.** TypeORM cannot express everything: expression indexes (such as the
   `lower(name)` unique indexes) are written by hand and their entity `@Index` uses
   `synchronize: false` so TypeORM leaves them alone. Add a short doc comment explaining why the
   migration exists.

5. **Apply it, then check it reverts cleanly**:

   ```bash
   npm run db:migrate -w apps/api
   npm run db:migrate:revert -w apps/api
   npm run db:migrate -w apps/api
   ```

6. **Run the tests.** The integration suite rebuilds the test database from all migrations, so a
   broken migration fails fast:

   ```bash
   npm test -w apps/api
   ```

7. **Document it** in [DATABASE.md](../DATABASE.md) (tables, constraints, migrations list) and in the
   changelog.

Never edit a migration that has been released; add a new one instead.
