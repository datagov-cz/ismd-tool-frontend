# ISMD Tool Frontend

Web application for creating and editing vocabularies, concepts and diagrams. The Next.js server serves the UI under `/popisujeme`, handles Keycloak sign-in and forwards data requests to the ISMD Tool backend.

## Run locally

Use Node.js 26 LTS and npm. From the repository root, create a local configuration on first setup.

```bash
npm ci
cp -n .env.local.example .env.local
```

Choose the [local stack or deployed DEV services](docs/LOCAL_DEVELOPMENT_SETUP.md#choose-a-backend), set the matching values in `.env.local` and run `npm run dev`. Open [ISMD Tool](http://localhost:3000/popisujeme).

## Developer documentation

| Guide                                                                       | What it covers                                                           |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Local development](docs/LOCAL_DEVELOPMENT_SETUP.md)                        | Node, Docker Compose, Keycloak, OpenAPI generation and troubleshooting   |
| [Environment variables](docs/ENVIRONMENT_VARIABLES.md)                      | Build and runtime configuration, preview access, telemetry               |
| [Frontend architecture](docs/FRONTEND_ARCHITECTURE.md)                      | Routing, sessions, API proxy, generated client, translations and content |
| [Offline editing](docs/OFFLINE_EDITING.md)                                  | Form drafts, queued writes, service worker and recovery checks           |
| [Diagram editor](docs/DIAGRAM_LAYER.md) · [Česky](docs/DIAGRAM_LAYER_CS.md) | Canvas initialization, saving, materialization and conflicts             |
| [Testing and CI](docs/TESTING_CI_PITFALLS.md)                               | PR checks, release smoke tests, dependency upgrades and Docker builds    |

Run `npm run build`, `npm run lint` and `npm run check-types` before opening a PR.
