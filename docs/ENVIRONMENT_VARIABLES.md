# Environment Variables

The frontend reads configuration in three places. Next.js embeds public variables during the build, the server reads deployment settings, and Docker Compose expands its own variables before creating a container. See [local setup](LOCAL_DEVELOPMENT_SETUP.md) for complete mode A and B examples.

## Build settings

| Variable                 | Value                                   | Effect                                                                                                      |
| ------------------------ | --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_BASE_PATH`  | `/popisujeme` in Docker and the example | Prefix for routes, API calls, icons, manifest and service worker scope. Set it explicitly for local builds. |
| `NEXT_PUBLIC_DISABLE_SW` | Empty or unset enables registration     | Any nonempty string, including `false` or `0`, selects the cleanup branch. Use `1` during development.      |

[Next configuration](../next.config.ts) defaults to `/popisujeme` when the variable is missing. Several client helpers fall back to an empty prefix. Set the same path for build and runtime, with a leading slash and no trailing slash. Changing the container environment alone cannot change already compiled browser URLs.

[Providers](../src/app/providers.tsx) unregisters service workers and deletes Cache Storage entries on the origin when disabled. Use a separate origin for unrelated apps during development. The Dockerfile exposes the base path as a build argument. It does not expose a build argument for the service worker flag.

## Server and authentication

| Variable                 | Required for                         | Example or default                                                                                                                                      |
| ------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BE_URL`                 | Forwarding backend calls             | `http://127.0.0.1:8081/popisujeme` on the host. Include the backend context and omit the trailing slash. Missing value returns HTTP 500 from the proxy. |
| `NEXTAUTH_URL`           | Login callbacks and federated logout | Public URL ending in `/popisujeme/api/auth`. Local npm uses port 3000, Compose uses 3001.                                                               |
| `NEXTAUTH_SECRET`        | Stable signed/encrypted sessions     | Generate a random secret and keep it consistent across replicas. Rotation invalidates old sessions.                                                     |
| `KEYCLOAK_ISSUER`        | OIDC discovery, refresh and logout   | Realm issuer such as `http://localhost:8080/realms/ismd`.                                                                                               |
| `KEYCLOAK_CLIENT_ID`     | Keycloak login                       | `ismd-app` in the local example.                                                                                                                        |
| `KEYCLOAK_CLIENT_SECRET` | Confidential clients                 | Leave empty for the public DEV client.                                                                                                                  |
| `KEYCLOAK_IDP_HINT`      | Optional default identity provider   | A value such as `caais` requests a direct redirect. Leave empty to allow Keycloak's login page.                                                         |
| `KEYCLOAK_ACR_VALUES`    | Optional assurance level             | Forwarded as `acr_values` on authorization requests.                                                                                                    |
| `KEYCLOAK_NIA_ENABLED`   | Optional NIA login button            | Only the literal `true` enables the button. Configure the provider in Keycloak separately.                                                              |
| `environment`            | UI environment label                 | Lowercase name read by the root layout. Defaults to `development`.                                                                                      |
| `NODE_ENV`               | Next.js execution mode               | The Docker build sets `production`. Run production bundles with `production`.                                                                           |

Use server-side secrets for credentials. The root layout sends the environment label, NIA flag and base path to client components. The sign-in flow is described in [frontend architecture](FRONTEND_ARCHITECTURE.md#authentication-and-api-requests).

## Site availability

[The request proxy](../src/proxy.ts) reads `SITE_STATUS` on requests matched by its route configuration.

| Value                    | Behavior                                              |
| ------------------------ | ----------------------------------------------------- |
| `live`, unset or unknown | Serve the requested route.                            |
| `coming_soon`            | Rewrite to `/coming-soon` and use the reduced layout. |
| `maintenance`            | Rewrite to `/maintenance` and use the reduced layout. |

The matcher covers the bare base path. It excludes Next.js static files and images, favicon, assets, `api/health` and `api/auth`. Requests to `api/backend` and content APIs can therefore receive HTML while gated. Check response content type before debugging JSON parsing.

`SITE_PREVIEW_SECRET` enables an optional preview. A matching `?nahled=<secret>` sets a Secure, HttpOnly cookie named `dia-nahled` for 30 days and redirects to a URL without that parameter. Use HTTPS and keep the preview URL out of shared logs. `?nahled=ne` clears the cookie. Blank values and `ne` disable the secret. Rotating it invalidates issued cookies. Preview access leaves application authentication unchanged.

## Application Insights

[Server instrumentation](../src/instrumentation.node.ts) starts Azure Monitor only when both `OTEL_SERVICE_NAME` and `APPLICATIONINSIGHTS_CONNECTION_STRING` are populated. The first names the service and the second selects the destination. Leave both unset for local development. [Instrumentation registration](../src/instrumentation.ts) checks the Next.js-provided `NEXT_RUNTIME` for `nodejs`.

## Compose inputs

| Input                       | Default or use                                                            |
| --------------------------- | ------------------------------------------------------------------------- |
| `TOOL_FRONTEND_IMAGE`       | `ghcr.io/datagov-cz/ismd-tool-frontend-dev:latest`                        |
| `TOOL_FRONTEND_PULL_POLICY` | `missing` in the base Compose file                                        |
| `TOOL_BE_URL`               | Maps to `BE_URL`. Defaults to `http://ismd-tool-backend:8080/popisujeme`. |
| `TOOL_FRONTEND_PATH`        | Local build context, defaults to `.` in the build override                |

See [docker-compose.yml](../docker-compose.yml), [build override](../docker-compose.build.yml) and [Dockerfile](../Dockerfile). The local Compose file supplies its own auth values and defaults `NODE_ENV` to `development`. Set `NODE_ENV=production` when checking production runtime behavior.
