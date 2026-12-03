import { QueryClient, QueryObserverBaseResult } from '@tanstack/react-query';
import axios from 'axios';

type PendingState = Pick<QueryObserverBaseResult, 'isPending' | 'fetchStatus'>;

type OffsetPage = {
  data?: { offset: number; items: unknown[]; totalCount: number };
};

/** Offset of the page after this one, undefined when it was the last. */
export const nextPageOffset = ({ data }: OffsetPage) => {
  if (!data || data.items.length === 0) return undefined;
  const next = data.offset + data.items.length;
  return next < data.totalCount ? next : undefined;
};

const MAX_RETRIES = 3;

/** A 4xx answer will not change on retry; network errors and 5xx may. */
export const shouldRetryQuery = (failureCount: number, error: unknown) => {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  if (status !== undefined && status >= 400 && status < 500) return false;
  return failureCount < MAX_RETRIES;
};

export const isQueryLoading = ({ isPending, fetchStatus }: PendingState) =>
  isPending && fetchStatus !== 'paused';

/**
 * Every vocabulary's renamed-references list: a rename leaves its stale references in other vocabularies, and an edit
 * that fixes one clears it.
 */
export const invalidateRenamedReferences = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({
    predicate: ({ queryKey }) =>
      typeof queryKey[0] === 'string' &&
      queryKey[0].endsWith('/renamed-references'),
  });
