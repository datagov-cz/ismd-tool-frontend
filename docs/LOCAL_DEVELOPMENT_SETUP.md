# ISMD Tool Frontend - Local Development Setup Guide

## Table of Contents

- [Prerequisites](#prerequisites)
- [Choose a backend](#choose-a-backend)
- [Start the frontend](#start-the-frontend)
- [Docker Compose](#docker-compose)
- [Regenerate the API client](#regenerate-the-api-client)
- [Troubleshooting](#troubleshooting)

## Prerequisites

Use Git, Node.js 26 LTS and npm. Docker Compose is optional for the frontend. The backend repository covers its own dependencies in `docs/LOCAL_DEVELOPMENT_SETUP.md`.

```bash
node --version
npm --version
npm ci
cp -n .env.local.example .env.local
openssl rand -base64 32
```

Use the generated value as `NEXTAUTH_SECRET` in the ignored `.env.local`. Keep it stable across restarts. On Windows, copy the example without overwriting existing settings and use a random secret from your password manager.

## Choose a backend

The browser always connects to the local Next.js server. Use these common settings for both modes on port 3000.

```dotenv
NEXT_PUBLIC_BASE_PATH=/popisujeme
NEXTAUTH_URL=http://localhost:3000/popisujeme/api/auth
KEYCLOAK_CLIENT_ID=ismd-app
KEYCLOAK_CLIENT_SECRET=
NEXT_PUBLIC_DISABLE_SW=1
```

### A. Local backend and Keycloak

First start the Tool backend and its dependencies. Use the issuer advertised by your Keycloak realm. A setup with Keycloak mounted under `/popisujeme/auth` uses the following values.

```dotenv
BE_URL=http://127.0.0.1:8081/popisujeme
KEYCLOAK_ISSUER=http://localhost:8080/popisujeme/auth/realms/ismd
```

If Keycloak serves the realm at the root, use `http://localhost:8080/realms/ismd`. Both the browser and the Next.js process need to reach this issuer. For a host backend reached from Docker Desktop, use `host.docker.internal` in `BE_URL`. Check the two services independently.

```bash
curl -fsS http://127.0.0.1:8081/popisujeme/v3/api-docs -o /dev/null
curl -fsS http://localhost:8080/popisujeme/auth/realms/ismd/.well-known/openid-configuration
```

Verify that the discovery document's `issuer` matches `KEYCLOAK_ISSUER` exactly and that the client accepts `http://localhost:3000/popisujeme/api/auth/callback/keycloak`.

### B. Local frontend with deployed DEV services

```dotenv
KEYCLOAK_ISSUER=https://oha03.dia.gov.cz/popisujeme/auth/realms/ismd
BE_URL=https://oha03.dia.gov.cz/popisujeme/be
```

The public DEV client accepts localhost redirects and web origins. The DEV gateway strips the extra `/be` prefix before forwarding to the backend. TEST and PROD keep their backends internal and do not accept localhost callbacks. Keep `NEXTAUTH_URL` on localhost. Any edits in this mode write to shared DEV data.

## Start the frontend

```bash
npm run dev
```

Open [the home page](http://localhost:3000/popisujeme) and [the API documentation](http://localhost:3000/popisujeme/api-docs). The following requests isolate local content, NextAuth and backend connectivity. The last request needs a working backend.

```bash
base=http://localhost:3000/popisujeme
curl -fsS "$base/api/hint-tree"
curl -fsS "$base/api/auth/providers"
curl -fsS "$base/v3/api-docs" -o /dev/null
```

Restart the server after changing environment variables. For a production check, stop the dev server, run `npm run build` and then `npm start` with the same base path.

## Docker Compose

| Command                                                                       | Source                                                |
| ----------------------------------------------------------------------------- | ----------------------------------------------------- |
| `docker compose up`                                                           | Configured image, defaulting to the DEV image in GHCR |
| `docker compose -f docker-compose.yml -f docker-compose.build.yml up --build` | Local checkout                                        |
| `docker compose logs -f ismd-tool-frontend`                                   | Server logs                                           |
| `docker compose down`                                                         | Stop this Compose project                             |

Open [localhost on port 3001](http://localhost:3001/popisujeme). Compose publishes container port 3000 on host port 3001 and configures the auth URL accordingly. The default backend address is `http://ismd-tool-backend:8080/popisujeme` on `ismd-network`. When the backend runs on the host instead, set `TOOL_BE_URL=http://host.docker.internal:8081/popisujeme` for Compose. The frontend Compose file only starts the frontend.

Review `docker compose config` locally before debugging authentication. Compose uses its own environment settings and does not automatically pass the Next.js `.env.local` into the container. The local Compose secrets are for development only.

## Regenerate the API client

Start a local backend matching the target branch. [Orval configuration](../orval.config.cjs) reads the schema directly from port 8081 even in mode B.

```bash
curl -fsS http://localhost:8081/popisujeme/v3/api-docs -o /dev/null
npm run generate:api
git diff --stat -- src/api/generated.ts
npm run check-types
```

Review changed operation names, query keys, request bodies and response envelopes. Update callers and [offline mutation defaults](OFFLINE_EDITING.md) together. Keep custom transport logic in [axios-instance.ts](../src/axios-instance.ts). Regeneration replaces the generated file.

## Troubleshooting

| Symptom                                 | First check                                                                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Home page returns 404 at `/`            | Open the configured base path, normally `/popisujeme`.                                                                                           |
| Login returns to DEV or the wrong port  | Check the origin and `/api/auth` suffix of `NEXTAUTH_URL`. Compare the callback with Keycloak's registered URI.                                  |
| Swagger loads but data requests fail    | Public schema requests skip session lookup. Inspect `/api/backend/api/user/me` after login and verify the backend URL from the server's network. |
| Edits disappear after a browser refresh | Check [service worker and draft storage](OFFLINE_EDITING.md) before clearing browser data.                                                       |
| Missing icons or stale chunks           | Check the base path in Network, disable the service worker for local development and restart with the repository's npm scripts.                  |

See also [environment variables](ENVIRONMENT_VARIABLES.md) and [CI checks](TESTING_CI_PITFALLS.md).
