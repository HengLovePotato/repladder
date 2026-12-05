# Security policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 0.1.x   | Yes       |

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Instead, report them privately through
GitHub's [private vulnerability reporting](https://github.com/YOUR-USERNAME/repladder/security/advisories/new)
for this repository.

Include what you found, how to reproduce it, the affected version or commit and the impact you
expect. You can expect an acknowledgement within a few days and an assessment with a planned fix
or mitigation after that. Once a fix is released, we are happy to credit you in the changelog
unless you prefer otherwise.

## Security model in brief

- Passwords are hashed with bcrypt; login errors do not reveal whether an email exists.
- Access tokens are HS256 JWTs signed with `JWT_SECRET`; the API refuses to start in production
  with a secret shorter than 32 characters.
- Sign-in and registration are rate-limited per client.
- Every query is scoped to the signed-in user; other users' resources answer `404`.
- Inputs are validated against DTO whitelists; unknown fields are rejected.
- helmet sets security headers; CORS is limited to `CORS_ORIGINS`.
- Errors never include stack traces or SQL.

Known trade-offs (token in `localStorage`, no server-side revocation, in-memory rate limiting) are
documented in [ADR 0002](docs/adr/0002-stateless-jwt-bearer-auth.md) and the
[architecture limitations](docs/ARCHITECTURE.md#10-known-limitations).

## For operators

- Generate a unique secret: `openssl rand -hex 32`.
- Change the default database password from `docker-compose.yml`.
- Serve the app over HTTPS only and expose only the web container.
- Keep dependencies current; Dependabot opens weekly update pull requests.
