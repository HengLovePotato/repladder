# 0002. Stateless JWT bearer authentication

- Status: accepted
- Date: 2026-12-06

## Context and problem statement

Every API route except health and sign-in must know who the caller is. The web app is served from
the same origin as the API (nginx/Vite proxy), but other clients may follow. How do clients
authenticate, and where does the web app keep the credential?

## Decision drivers

- No extra infrastructure (no Redis, no session table) for a single-host deployment.
- Simple for non-browser clients and for integration tests.
- Reasonable protection against common web attacks.

## Considered options

1. **Signed JWT access token sent as `Authorization: Bearer`, stored in `localStorage`**
2. Server-side sessions with an `HttpOnly` cookie
3. JWT in an `HttpOnly` cookie plus CSRF tokens

## Decision outcome

Chosen option: **1**. A global `JwtAuthGuard` verifies an HS256 token signed with `JWT_SECRET`
(`JWT_EXPIRES_IN`, default 12 h); routes opt out with `@Public()`. Passwords are hashed with bcrypt.
Login and registration are rate-limited, return identical errors for unknown emails and wrong
passwords, and compare against a dummy hash for unknown emails to even out timing.

### Consequences

- Good: stateless; any API instance can verify any request.
- Good: no CSRF exposure because browsers never attach the token automatically.
- Good: trivial to use from curl, tests and future mobile clients.
- Bad: the token is readable by JavaScript, so an XSS bug could steal it. Mitigations: React escapes
  output by default, no `dangerouslySetInnerHTML`, helmet security headers, short expiry.
- Bad: no server-side revocation or "sign out everywhere" until expiry. If needed, add a token
  version column on `users` and include it in the JWT (a future ADR).
- Bad: no refresh token; users sign in again after expiry.

## Pros and cons of the options

### Bearer JWT in localStorage

- Good, because zero server state and the same mechanism for every client.
- Bad, because of the XSS exposure described above.

### Server-side session cookie

- Good, because `HttpOnly` cookies are not readable by scripts and sessions can be revoked.
- Bad, because it needs a session store and CSRF protection, and is awkward for non-browser clients.

### JWT in HttpOnly cookie + CSRF token

- Good, because it combines statelessness with script-inaccessible storage.
- Bad, because it needs CSRF handling and a cookie-aware CORS setup; more moving parts than this project needs today.
