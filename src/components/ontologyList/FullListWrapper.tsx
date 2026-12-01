'use client';

import { useMemo, useState } from 'react';
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useDebounceValue } from 'usehooks-ts';

import {
  getGetOntologyListQueryKey,
  getOntologyList,
  listAllNkdOntologies,
  NkdOntologyListItemDto,
  OntologySummaryDto,
} from '@/api/generated';
import { nextPageOffset } from '@/lib/query';
import {
  DictionaryCardProps,
  getPreferredTranslation,
} from '../shared/DictionaryCard/DictionaryCard';

import { OntologyList } from './OntologyList';

const LIMIT = 20;
const SEARCH_DEBOUNCE_MS = 300;

const ismdToCardItem = (
  item: OntologySummaryDto,
): DictionaryCardProps | null => {
  if (!item.id || (!item.name && !item.popis)) return null;

  return {
    title: getPreferredTranslation(item.name) ?? '',
    titleTranslations: item.name,
    text: getPreferredTranslation(item.popis),
    textTranslations: item.popis,
    concepts: item.conceptCount ?? 0,
    modified: item.updatedAt ? new Date(item.updatedAt) : undefined,
    id: item.id,
    type: 'ISMD',
    link: `/dictionary/${item.slug}`,
  };
};

const nkdToCardItem = (
  item: NkdOntologyListItemDto,
): DictionaryCardProps | null => {
  const hasName = item.název && Object.keys(item.název).length > 0;
  const hasDescription = item.popis && Object.keys(item.popis).length > 0;
  if (!hasName && !hasDescription) return null;

  return {
    title: getPreferredTranslation(item.název) ?? '',
    titleTranslations: item.název,
    text: getPreferredTranslation(item.popis),
    textTranslations: item.popis,
    concepts: item['počet-pojmů'] ?? 0,
    modified: item['časový-okamžik-poslední-změny']
      ? new Date(item['časový-okamžik-poslední-změny'])
      : undefined,
    ontologyIRI: item.iri ?? '',
    type: 'NKD',
    link: `/dictionary/nkd?iri=${encodeURIComponent(item.iri ?? '')}`,
  };
};

export const FullListWrapper = () => {
  const [filterQuery, setFilterQuery] = useState('');
  const [debouncedFilterQuery] = useDebounceValue(
    filterQuery,
    SEARCH_DEBOUNCE_MS,
  );
  const searchQuery = debouncedFilterQuery.trim();
  const {
    data: ismdData,
    isLoading: isLoadingISMD,
    isPlaceholderData: isSearchingISMD,
    isFetchingNextPage: isFetchingNextISMD,
    fetchNextPage: fetchNextISMD,
    hasNextPage: hasNextISMD,
  } = useInfiniteQuery({
    queryKey: [...getGetOntologyListQueryKey(), 'infinite', 'all', searchQuery],
    queryFn: ({ pageParam, signal }) =>
      getOntologyList(
        { q: searchQuery || undefined, limit: LIMIT, offset: pageParam },
        undefined,
        signal,
      ),
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    getNextPageParam: nextPageOffset,
  });
  // NKD follows ISMD in the list, so it starts only after the last ISMD page.
  const showNKD = !isLoadingISMD && !hasNextISMD;
  const {
    data: nkdData,
    isLoading: isLoadingNKD,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey: ['nkd-ontologies', 'full-list'],
    enabled: showNKD,
    queryFn: ({ pageParam }) =>
      listAllNkdOntologies({ offset: pageParam, limit: LIMIT }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const lastCount = lastPage.data?.ontologies?.length ?? 0;
      if (lastCount < LIMIT) return undefined;

      return allPages.reduce(
        (total, page) => total + (page.data?.ontologies?.length ?? 0),
        0,
      );
    },
  });

  const items = useMemo(() => {
    const ismdItems =
      ismdData?.pages
        .flatMap((page) => page.data?.items ?? [])
        .map(ismdToCardItem) ?? [];
    const nkdItems = showNKD
      ? (nkdData?.pages
          .flatMap((page) => page.data?.ontologies ?? [])
          .map(nkdToCardItem) ?? [])
      : [];
    const normalizedQuery = searchQuery.toLocaleLowerCase('cs');

    return [...ismdItems, ...nkdItems]
      .filter((item): item is DictionaryCardProps => item !== null)
      .filter(
        (item) =>
          item.type === 'ISMD' ||
          !normalizedQuery ||
          item.title.toLocaleLowerCase('cs').includes(normalizedQuery) ||
          item.text?.toLocaleLowerCase('cs').includes(normalizedQuery),
      );
  }, [searchQuery, ismdData, nkdData, showNKD]);

  return (
    <OntologyList
      items={items}
      isFetching={
        isLoadingISMD ||
        isSearchingISMD ||
        isFetchingNextISMD ||
        isLoadingNKD ||
        isFetchingNextPage
      }
      hasMore={hasNextISMD || hasNextPage}
      onLoadMore={() => {
        if (hasNextISMD) void fetchNextISMD();
        else if (hasNextPage) void fetchNextPage();
      }}
      filterQuery={filterQuery}
      onFilterChange={setFilterQuery}
    />
  );
};
