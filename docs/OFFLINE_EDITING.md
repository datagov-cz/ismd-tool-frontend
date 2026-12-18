# Offline Editing and Recovery

A draft, a queued submission and a cached page have different lifetimes. Before clearing browser storage, determine which one contains the user's work.

## Storage map

| Location                                                                            | Contents                                                                                       | Owner                                                          |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| localStorage, `ontology-create-form` and `dictionary-draft:edit:<slug>`             | Vocabulary form values                                                                         | [useFormDraft](../src/hooks/useFormDraft.ts)                   |
| localStorage, `concept-draft:create:<ontologySlug>` and `concept-draft:edit:<slug>` | Concept form values                                                                            | [Draft keys](../src/lib/draftKeys.ts)                          |
| localStorage, `ontology-create-ai-draft`                                            | Selected legal act, suggestions, selected references, job with an ID and initial failure state | [Vocabulary draft store](../src/store/vocabularyDraftStore.ts) |
| localStorage, `ISMD_OFFLINE_CACHE`                                                  | Resumable paused submissions                                                                   | [QueryProvider](../src/components/contexts/QueryProvider.tsx)  |
| IndexedDB, `ISMDOfflineDB.uploadFileDrafts`                                         | Upload drafts with a file blob and creation date                                               | [Dexie schema](../src/lib/db.ts)                               |
| Cache Storage, `ismd-tool-v1`                                                       | Responses handled by the service worker                                                        | [sw.js](../public/sw.js)                                       |

## From typing to a completed submission

1. The form hook reads its draft on mount and calls `reset` with `keepDefaultValues`. The dirty indicator still compares the restored data with the original defaults. Changes store a complete snapshot. Quota errors can prevent persistence.
2. [useSubmitForm](../src/hooks/useSubmitForm.ts) checks the online manager before invoking the mutation. Offline submission can reset the form and clear its key immediately. The pending mutation now carries the write. A saved-offline toast confirms queuing only.
3. [Mutation defaults](../src/lib/offlineMutationDefaults.ts) register functions before restoration. The global mutation network mode is `always`. The five [registered operations](../src/lib/offlineMutations.ts) use `online` so they pause offline.
4. The persister keeps only paused mutations with a registered function. It excludes query results, uses the cache version `v1` and accepts persisted data up to 24 hours old. After restoration it resumes paused work and invalidates queries.
5. Success handlers clear relevant drafts, notify the user and invalidate affected queries. If a submission fails, inspect the response and verify the backend record before resubmitting to avoid duplicate writes.

| Registered operation                   | Data refreshed on success                         |
| -------------------------------------- | ------------------------------------------------- |
| `createOntology`, `createWithConcepts` | Vocabulary list                                   |
| `editOntology`                         | Vocabulary detail, list and renamed references    |
| `createConcept`                        | Parent vocabulary and new concept                 |
| `editConcept`                          | Concept, parent vocabulary and renamed references |

Diagram saves, materialization and uploads are outside this registry. To add an offline action, supply its generated mutation options, a stable key, serializable variables and success/error handlers that can run after a page reload.

## AI suggestions

[useVocabularyJob](../src/hooks/useVocabularyJob.ts) polls while a job ID is present. The [polling interval](../src/lib/aiPolling.ts) is two seconds for the first 30 seconds, five seconds until two minutes and ten seconds afterwards. A completed job updates the draft, a failed job records failure, and a missing job or HTTP 404 cancels tracking. Other request errors expose the reconnecting state.

## Browser cache and logout

The service worker handles GET requests and skips the app's `/api/` prefix. It uses cache-first for `/_next/static/` and network-first for other eligible requests, with a home page fallback for offline navigation. A page may render even when its data requests cannot run. See [service worker settings](ENVIRONMENT_VARIABLES.md#build-settings).

[Draft cleanup](../src/utils/clearUserDrafts.ts) resets the AI store and removes known localStorage form keys on sign-out. It does not explicitly remove the mutation cache, IndexedDB uploads or Cache Storage. Resolve pending writes before changing accounts on a shared browser.

## Reproduce an offline edit

Use disposable data and a dedicated browser profile. Open the form online, change a field, refresh and confirm that the value and dirty indicator return. Then use DevTools to go offline, submit once and inspect the paused mutation in localStorage. Restore connectivity, check for one successful write in Network and confirm the resulting value after a fresh read. When testing reloads while offline, first enable the service worker and visit the page online so its application files can be cached.
