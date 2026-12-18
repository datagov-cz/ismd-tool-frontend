# Testing, CI and Release Checks

## Reproduce the PR checks

Use Node.js 26 and npm in a clean checkout. [The reusable test workflow](../.github/workflows/reusable-test.yml) runs the following commands in order.

```bash
npm ci
npm run build
npm run lint
npm run check-types
```

The build produces route types for TypeScript. ESLint runs separately and exits with an error on violations classified as errors. Warnings remain visible in the log. The repository has no `npm test` script. Use the smoke checks below for behavioral coverage.

[The PR workflow](../.github/workflows/pr.yml) also runs dependency review. For ordinary PRs it blocks newly introduced high or critical findings. Dependabot PRs use warning mode for that job. The PR gate evaluates both job results. A local `npm audit` checks the resolved dependency tree, so its findings can differ from a PR comparison.

## Release smoke checks

For local addresses and credentials see [local development](LOCAL_DEVELOPMENT_SETUP.md). Use a disposable vocabulary for write tests. When connected to deployed DEV, changes affect that shared service.

| Area            | Action                                                                                                                           | Expected result                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Public shell    | Load `/popisujeme` directly and refresh once. Toggle the theme and the search filter.                                            | Icons load under `/popisujeme/assets/icons`. The filter arrow follows the open state. No hydration mismatch appears in the console.              |
| Content         | Open help, search for a word in a known file, open a result and visit `/blogs/clanek-1`.                                         | The file opens, the article renders headings, a table and code, and content APIs return JSON.                                                    |
| Session         | Sign in, inspect the profile request, sign out and sign in again.                                                                | The callback returns to the local frontend. The profile comes from `/api/backend/api/user/me`. Federated logout reaches the configured provider. |
| Forms           | Submit a missing required value, add another language, correct both entries and save.                                            | Validation messages track the appropriate field. Reopening the record shows the saved values.                                                    |
| Transport       | Open `/api-docs` and inspect the schema request. Try a vocabulary search.                                                        | Swagger renders inside its frame. API requests stay on the frontend origin and preserve query parameters.                                        |
| Offline editing | Follow the [offline edit procedure](OFFLINE_EDITING.md#reproduce-an-offline-edit).                                               | A paused write resumes on reconnect. Check the backend result before retrying.                                                                   |
| Diagram         | Run the [diagram regression check](DIAGRAM_LAYER.md#regression-check) as owner and verify read-only access with another account. | Drag, undo, save, reload, materialization and export preserve the intended data.                                                                 |
| Maintenance     | Start with `SITE_STATUS=maintenance`. Visit the base path, a nested page and `/api/auth/providers`.                              | Both pages show the reduced maintenance layout. The provider endpoint still returns JSON.                                                        |

## Upgrading dependencies

1. Inspect `npm outdated` and the peer dependencies of the affected packages. Keep Next.js and `@next/mdx` aligned. Update the React type overrides together with both type packages.
2. Run `npm ls --all` and `npm audit`. Review the lockfile for both macOS and Linux native binaries, including the musl variants of SWC, Tailwind and Lightning CSS used on Alpine.
3. Keep changes to generated API contracts separate from generator upgrades. Orval uses Axios with the custom mutator. Inspect the output for relative URLs, query keys, mutation names and multipart requests when regenerating.
4. Repeat the clean install, build, lint and type check. Verify local startup and the relevant smoke checks.

### Compatibility constraints

| Packages                         | Why the version matters                                                                                                                                                                                               |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint and Next.js plugins       | The React and import plugins used by the current Next.js configuration declare support through ESLint 9. Recheck both before moving to 10.                                                                            |
| TypeScript and typescript-eslint | The installed parser stack requires TypeScript below 6.1. Check its peer range before upgrading to 7.                                                                                                                 |
| Azure Monitor                    | The scoped HTTP instrumentation override keeps the [OpenTelemetry fix](https://github.com/advisories/GHSA-3v2p-hm54-8qcq) while retaining the SDK's 2.x core generation. Recheck the override when upgrading the SDK. |
| Tailwind typography              | The plugin pins an older selector parser. Remove the scoped override once its dependency resolves to a patched version and verify the blog styles.                                                                    |

### Build and runtime differences

- Both `npm run dev` and `npm run build` select Webpack explicitly. The [Next.js 16 migration guide](https://nextjs.org/docs/app/guides/upgrading/version-16) explains the bundler switch. Running bare `next dev` can skip the icon replacement in [next.config.ts](../next.config.ts).
- Design system 4.7.3 supplies stable IDs for server rendering. Check ID references and the search dropdown after changing it. The optional `npm run copy:icons` and `npm run copy:fonts` commands overwrite matching files in the checkout. Review asset diffs separately.
- [Docker](../Dockerfile) installs with `--ignore-scripts`, builds in production mode, then installs runtime dependencies with `--omit=dev`. It starts the regular Next.js server through `npm start`. Keep runtime configuration imports in production dependencies. Keep help and blog sources in the image because the server reads them on demand.
- [The Docker workflow](../.github/workflows/reusable-docker-build.yml) runs a separate build before building the image. A successful host build cannot verify the Alpine binaries or the files copied to the runtime stage.

## Local container check

```bash
docker compose -f docker-compose.yml -f docker-compose.build.yml config --quiet
NODE_ENV=production docker compose -f docker-compose.yml -f docker-compose.build.yml up --build
```

On port 3001, check `/popisujeme/api/blogs` and `/popisujeme/api/hint-tree` for **nonempty** results. Both endpoints can return an empty array when source content is missing. For login or backend failures, check the container's issuer, network and `BE_URL` using the [environment guide](ENVIRONMENT_VARIABLES.md).
