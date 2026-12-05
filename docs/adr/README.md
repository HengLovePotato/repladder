# Architecture decision records

Significant decisions are recorded as [MADR 4](https://adr.github.io/madr/) documents. Each record
captures the context at the time, the options considered and the consequences, so later changes
can be made deliberately. To change a decision, add a new ADR that supersedes the old one.

| #    | Decision                                                                                                     | Status   | Date       |
| ---- | ------------------------------------------------------------------------------------------------------------ | -------- | ---------- |
| 0001 | [Monorepo with a NestJS API and a React SPA](0001-nestjs-api-and-react-spa-monorepo.md)                      | Accepted | 2026-12-06 |
| 0002 | [Stateless JWT bearer authentication](0002-stateless-jwt-bearer-auth.md)                                     | Accepted | 2026-12-06 |
| 0003 | [Keep business rules in pure functions behind the service layer](0003-pure-domain-logic-in-service-layer.md) | Accepted | 2026-12-06 |
| 0004 | [TypeORM with hand-reviewed migrations instead of Prisma](0004-typeorm-over-prisma.md)                       | Accepted | 2026-12-06 |

New records start from this skeleton:

```markdown
# NNNN. Title

- Status: proposed | accepted | superseded by [NNNN](NNNN-....md)
- Date: YYYY-MM-DD

## Context and problem statement

## Decision drivers

## Considered options

## Decision outcome

### Consequences

## Pros and cons of the options
```
