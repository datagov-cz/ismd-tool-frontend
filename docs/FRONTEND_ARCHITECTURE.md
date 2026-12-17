# ISMD Tool Frontend - Architecture

The Tool exposes pages and server endpoints from one Next.js App Router application. A vocabulary is a **slovník** in the UI, a **dictionary** in page URLs and an **ontology** in most backend operations. A **pojem** is a **concept** in both routes and API calls.

## Source map

| Area             | Entry points                                                                                                                         | Responsibility                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Rendering        | [Root layout](../src/app/layout.tsx), [providers](../src/app/providers.tsx)                                                          | Per-request locale, session, environment, site status, theme and notifications |
| Vocabularies     | [dictionary routes](../src/app/dictionary), [detail](../src/components/dictionaryDetail), [editor](../src/components/dictionaryEdit) | Lists, create/edit, validation, comments and navigation to diagrams            |
| Concepts         | [concept routes](../src/app/concept), [form](../src/components/conceptForm), [detail](../src/components/conceptDetail)               | Local and NKD concepts, properties, relationships and suggestions              |
| Diagrams         | [dictionaryDiagram](../src/components/dictionaryDiagram)                                                                             | Controlled React Flow canvas and [diagram persistence](DIAGRAM_LAYER.md)       |
| Search and data  | [search](../src/app/search), [search controls](../src/components/searchInput), [dataset](../src/app/dataset)                         | Search results, type and source filters, dataset detail                        |
| Client state     | [hooks](../src/hooks), [stores](../src/store), [contexts](../src/components/contexts)                                                | Form lifecycles, panels, user state and [offline editing](OFFLINE_EDITING.md)  |
| Server endpoints | [API routes](../src/app/api)                                                                                                         | Sessions, forwarding, help and blog content                                    |

## Authentication and API requests

The following example traces a signed-in user's profile lookup. Paths shown in the browser include the default base path.

```mermaid
sequenceDiagram
    participant UI as CurrentUserProvider
    participant Client as Generated client and Axios
    participant Server as Next.js API route
    participant Auth as NextAuth and Keycloak
    participant BE as Tool backend
    UI->>Client: useGetCurrentUser()
    Client->>Server: GET /popisujeme/api/backend/api/user/me
    Server->>Auth: getServerSession(authOptions)
    opt Access token expired
        Auth->>Auth: Refresh via the realm token endpoint
    end
    Auth-->>Server: Session
    Server->>BE: GET BE_URL/api/user/me with bearer token
    BE-->>Server: Status, headers and body
    Server-->>Client: Stream response
    Client-->>UI: Response body in the query cache
```

1. [useLogin](../src/hooks/useLogin.ts) calls the Keycloak provider with a return path and optional `nia` or `caais` hint. [Auth callbacks](../src/lib/auth.ts) keep the access, refresh and ID tokens in the JWT. The session callback exposes the access token and any refresh error.
2. [CurrentUserProvider](../src/components/contexts/CurrentUserProvider.tsx) waits for an authenticated session before fetching the backend user. A user ID determines `isLoggedIn`. The role `ROLE_ADMIN` determines `isAdmin`. UI checks govern available controls. The backend enforces permissions.
3. [Axios](../src/axios-instance.ts) prefixes relative API URLs with `<basePath>/api/backend`, serializes arrays as repeated parameters and uses a 90-second timeout. The mutator resolves the HTTP response body. Many operations carry a second `data` field inside that body.
4. [The backend route](../src/app/api/backend/%5B...path%5D/route.ts) appends the remaining path and query to `BE_URL`. It copies Accept and Content-Type, adds a bearer token when available and streams the request body for writes. An anonymous request can reach the backend without a token.
5. On refresh failure, [SessionGuard](../src/components/contexts/SessionGuard.tsx) clears form drafts and signs out. For explicit [federated logout](../src/utils/federatedSignOut.ts), the browser obtains the Keycloak URL before clearing the local session. The browser then navigates to the logout endpoint. If this fails, local sign-out still runs and the identity provider may retain its session.

### Public API documentation

`/api-docs` embeds Swagger UI in an iframe. [Rewrites](../next.config.ts) send `/swagger-ui/*` and `/v3/api-docs` requests through the backend route. It bypasses session lookup for documentation paths and filters the backend's frame restriction from forwarded headers. The [site availability proxy](../src/proxy.ts) runs separately and can rewrite requests before they reach these handlers.

## Changing a backend operation

Regenerate the [API client](../src/api/generated.ts) from a matching schema using the [local setup guide](LOCAL_DEVELOPMENT_SETUP.md#regenerate-the-api-client). Review the generated URL, method, parameters and response shape. A generated absolute backend URL would bypass the configured browser proxy.

[Query client creation](../src/app/get-query-client.ts) creates a fresh instance on the server and reuses a browser instance. Queries remain fresh for one minute. [Retry logic](../src/lib/query.ts) stops on a 4xx response and allows up to three retries on other failures. A paused query can be pending without an active request.

Use the generated query key helpers when invalidating cached data. [useQueryInvalidator](../src/hooks/useQueryInvalidator.ts) accepts raw slugs and encodes them. For example, invalidating a diagram also refreshes diagram lists. Renames can affect references in other vocabularies, so ontology invalidation also refreshes renamed-reference queries.

## Content and presentation

- [Translation configuration](../src/i18n/request.ts) merges `messages/cs.json` and `messages/cs.hints.json` for the Czech UI. Language-specific concept values are separate form data.
- Help files live in [src/app/hints](../src/app/hints). Inspect `/api/hint-tree`, then use `/api/hint-file?filePath=...` with a URL-encoded path. Search uses `/api/hint-search?q=...`. For recommended files, check [route mappings](../src/lib/routeHints.ts) and `/api/hint-recommendations?pathname=/dictionary/create&isLoggedIn=true`.
- Each [blog](../src/app/blogs) directory contains a `page.mdx`. [The index](../src/lib/blogs.ts) reads the first level-one heading, while [MDX components](../mdx-components.tsx) render tables, links and code. Both blog and help APIs read files from disk at runtime.
- The [global CSS](../src/styles/globals.css) combines Tailwind, the government design system and local theme tokens. Webpack replaces the design system's icon loader with [govIconFetch](../src/lib/govIconFetch.ts) so requests include the base path.
