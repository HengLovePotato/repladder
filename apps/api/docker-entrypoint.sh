#!/bin/sh
# Applies pending migrations, optionally loads demo data, then starts the API.
set -e

echo "Running database migrations…"
node ../../node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js

if [ "${SEED_DEMO:-false}" = "true" ]; then
  echo "Seeding demo data (SEED_DEMO=true)…"
  node dist/database/seed.js
fi

exec "$@"
