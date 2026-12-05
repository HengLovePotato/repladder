# How to deploy RepLadder with Docker

This guide takes the Docker Compose stack from a laptop demo to a small production deployment on a
single host.

## 1. Run the stack

```bash
git clone https://github.com/YOUR-USERNAME/repladder.git && cd repladder
docker compose up --build -d
docker compose ps        # all three services should become "healthy"
```

The web app is on http://localhost:8080 and the API on http://localhost:3000/api.

## 2. Set production values

Create a `.env` file next to `docker-compose.yml` (Compose reads it automatically):

```dotenv
JWT_SECRET=<output of: openssl rand -hex 32>
SEED_DEMO=false
```

Then adjust `docker-compose.yml` or an override file (`docker-compose.override.yml`) for your host:

| Setting                                | Why                                                                 |
| -------------------------------------- | ------------------------------------------------------------------- |
| `POSTGRES_PASSWORD` and `DATABASE_URL` | Replace the default `repladder` password.                           |
| `CORS_ORIGINS`                         | Your public web origin, e.g. `https://lift.example.com`.            |
| Remove `ports` from `db` and `api`     | Only the web container needs to be reachable; nginx proxies `/api`. |
| `AUTH_RATE_LIMIT`                      | Lower it (e.g. `10`) for a public deployment.                       |

The API refuses to start in production if `JWT_SECRET` is shorter than 32 characters.

## 3. Put TLS in front

Run a reverse proxy that terminates HTTPS (Caddy, Traefik or nginx with Let's Encrypt) and forwards
to the `web` container on port 80. With Caddy, for example:

```text
lift.example.com {
    reverse_proxy localhost:8080
}
```

## 4. Upgrades

```bash
git pull
docker compose up --build -d
```

The API container applies pending migrations before it starts serving. Check the logs with
`docker compose logs -f api`.

## 5. Backups

```bash
docker compose exec db pg_dump -U repladder repladder | gzip > repladder-$(date +%F).sql.gz
# restore
gunzip -c repladder-2026-12-06.sql.gz | docker compose exec -T db psql -U repladder repladder
```

## 6. Load demo data on demand

```bash
docker compose exec api node dist/database/seed.js
```

This recreates the two demo accounts only; other users are untouched.
