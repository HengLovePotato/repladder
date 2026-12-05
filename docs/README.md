# RepLadder documentation

The docs are organised with the [Diátaxis](https://diataxis.fr/) framework: pick the section that
matches what you need right now.

| I want to…                 | Section       | Documents                                                                                                                                           |
| -------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **learn** by doing         | Tutorials     | [Getting started: from zero to your first PR](tutorials/getting-started.md)                                                                         |
| **solve** a specific task  | How-to guides | [Deploy with Docker](how-to/deploy.md) · [Add a database migration](how-to/add-a-migration.md)                                                      |
| **look up** exact facts    | Reference     | [API](API.md) · [OpenAPI spec](openapi.yaml) · [Database](DATABASE.md) · configuration and scripts in the [main README](../README.md#configuration) |
| **understand** how and why | Explanation   | [Architecture](ARCHITECTURE.md) · [How progression works](explanation/progression.md) · [Architecture decisions](adr/README.md)                     |

## Diagrams

Mermaid sources live in [`diagrams/`](diagrams/) next to rendered SVGs. GitHub renders the
Mermaid blocks embedded in the documents directly.

| Diagram                       | Source                                                  | Rendered                              |
| ----------------------------- | ------------------------------------------------------- | ------------------------------------- |
| C4 system context             | [c4-context.mmd](diagrams/c4-context.mmd)               | [svg](diagrams/c4-context.svg)        |
| C4 containers                 | [c4-container.mmd](diagrams/c4-container.mmd)           | [svg](diagrams/c4-container.svg)      |
| C4 API components             | [c4-component.mmd](diagrams/c4-component.mmd)           | [svg](diagrams/c4-component.svg)      |
| Entity-relationship           | [erd.mmd](diagrams/erd.mmd)                             | [svg](diagrams/erd.svg)               |
| Data flow, level 0            | [dfd-level0.mmd](diagrams/dfd-level0.mmd)               | [svg](diagrams/dfd-level0.svg)        |
| Data flow, level 1            | [dfd-level1.mmd](diagrams/dfd-level1.mmd)               | [svg](diagrams/dfd-level1.svg)        |
| Sequence: authentication      | [sequence-auth.mmd](diagrams/sequence-auth.mmd)         | [svg](diagrams/sequence-auth.svg)     |
| Sequence: plan, log, complete | [sequence-workout.mmd](diagrams/sequence-workout.mmd)   | [svg](diagrams/sequence-workout.svg)  |
| State: workout lifecycle      | [state-workout.mmd](diagrams/state-workout.mmd)         | [svg](diagrams/state-workout.svg)     |
| Flowchart: progression rules  | [progression-rules.mmd](diagrams/progression-rules.mmd) | [svg](diagrams/progression-rules.svg) |
| Deployment (Docker Compose)   | [deployment.mmd](diagrams/deployment.mmd)               | [svg](diagrams/deployment.svg)        |

To re-render after editing a source (Mermaid CLI installed outside the repo):

```bash
npm i -g @mermaid-js/mermaid-cli
for f in docs/diagrams/*.mmd; do mmdc -i "$f" -o "${f%.mmd}.svg" -b white -t neutral; done
```

## Project documents

[Contributing](../CONTRIBUTING.md) · [Code of conduct](../CODE_OF_CONDUCT.md) ·
[Security policy](../SECURITY.md) · [Changelog](../CHANGELOG.md) · [Publishing to GitHub](../PUSHING.md)
