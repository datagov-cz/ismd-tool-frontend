import { useCallback, useMemo, useRef, useState } from 'react';
import {
  GovFormGroup,
  GovFormInput,
  GovIcon,
} from '@gov-design-system-ce/react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useDebounceValue } from 'usehooks-ts';

import { search } from '@/api/generated';
import { MIN_SEARCH_QUERY_LENGTH } from '@/lib/constants';
import { Concept, getConceptId, getConceptKind } from '../../model/concept';

import { DiagramPickerConcept } from './DiagramConceptPicker';
import { FilterCheckbox } from './FilterCheckbox';

const SEARCH_LIMIT = 20;
type SearchKind = 'CLASS' | 'RELATIONSHIP';
const SEARCH_KINDS: SearchKind[] = ['CLASS', 'RELATIONSHIP'];

const matchesKind = (concept: Concept, selectedKind: SearchKind | null) => {
  const kind = getConceptKind(concept);
  if (kind === 'vlastnost') return false;
  return (
    !selectedKind ||
    (kind === 'trida' ? 'CLASS' : 'RELATIONSHIP') === selectedKind
  );
};

export const ConceptPickerSearch = ({
  conceptsInDiagram,
  activeConceptIds,
  selectedConceptIds,
  onActiveConceptClick,
}: {
  conceptsInDiagram: Concept[];
  activeConceptIds: Set<string>;
  selectedConceptIds: Set<string>;
  onActiveConceptClick: (_conceptId: string) => void;
}) => {
  const t = useTranslations('DictionaryDiagram.Picker');
  const [selectedKind, setSelectedKind] = useState<SearchKind | null>(null);
  const kinds = selectedKind ? [selectedKind] : SEARCH_KINDS;
  const [query, setQuery] = useState('');
  const [debouncedQuery] = useDebounceValue(query, 300);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['diagram-concept-picker-search', debouncedQuery, kinds],
      initialPageParam: { kinds, offset: 0 },
      enabled: debouncedQuery.trim().length >= MIN_SEARCH_QUERY_LENGTH,
      queryFn: ({ pageParam, signal }) =>
        Promise.all(
          pageParam.kinds.map(async (type) => {
            const response = await search(
              {
                q: debouncedQuery,
                type,
                limit: SEARCH_LIMIT,
                offset: pageParam.offset,
              },
              undefined,
              signal,
            );
            return { type, results: response.data?.results ?? [] };
          }),
        ),
      getNextPageParam: (lastPage, _pages, { offset }) => {
        // The API accepts one type per request. Only page types with more results.
        const nextKinds = lastPage
          .filter(({ results }) => results.length === SEARCH_LIMIT)
          .map(({ type }) => type);
        return nextKinds.length
          ? { kinds: nextKinds, offset: offset + SEARCH_LIMIT }
          : undefined;
      },
    });

  const searchConcepts = useMemo(
    () =>
      data?.pages
        .flatMap((page) => page.flatMap(({ results }) => results))
        .map((item): Concept => ({
          iri: item.iri,
          slug: item.slug,
          název: item.label ? { cs: item.label } : undefined,
          metadata: item,
        }))
        .filter((concept) => matchesKind(concept, selectedKind)) ?? [],
    [data, selectedKind],
  );

  const sentinelRef = useCallback(
    (node: HTMLDivElement | null) => {
      observerRef.current?.disconnect();
      if (!node) return;

      observerRef.current = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting && !isFetchingNextPage && hasNextPage) {
            fetchNextPage();
          }
        },
        { root: scrollContainerRef.current, threshold: 0.1 },
      );
      observerRef.current.observe(node);
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage],
  );

  const resultConcepts = useMemo(() => {
    const conceptsById = new Map(
      [
        ...conceptsInDiagram.filter((concept) =>
          matchesKind(concept, selectedKind),
        ),
        ...searchConcepts,
      ].map((concept) => [getConceptId(concept), concept]),
    );

    return Array.from(conceptsById.values()).sort((a, b) => {
      const activeDifference =
        Number(activeConceptIds.has(getConceptId(b))) -
        Number(activeConceptIds.has(getConceptId(a)));
      if (activeDifference) return activeDifference;

      return (
        Number(selectedConceptIds.has(getConceptId(b))) -
        Number(selectedConceptIds.has(getConceptId(a)))
      );
    });
  }, [
    activeConceptIds,
    conceptsInDiagram,
    searchConcepts,
    selectedConceptIds,
    selectedKind,
  ]);

  return (
    <div>
      <GovFormGroup>
        <GovFormInput
          autoComplete="off"
          placeholder={t('SearchOther')}
          size="s"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          iconStart={<GovIcon name="search" size="s" />}
        />
      </GovFormGroup>

      <div className="flex gap-4 pt-2">
        <FilterCheckbox
          label={t('Classes')}
          checked={selectedKind === 'CLASS'}
          onToggle={(checked) => setSelectedKind(checked ? 'CLASS' : null)}
        />
        <FilterCheckbox
          label={t('Relationships')}
          checked={selectedKind === 'RELATIONSHIP'}
          onToggle={(checked) =>
            setSelectedKind(checked ? 'RELATIONSHIP' : null)
          }
        />
      </div>
      {resultConcepts.some((concept) =>
        selectedConceptIds.has(getConceptId(concept)),
      ) && (
        <div className="z-10 flex flex-col gap-1.5 border-b mt-2 border-gray-border/50 bg-white dark:bg-diagram-surface-raised pb-1.5">
          {resultConcepts
            .filter((concept) => selectedConceptIds.has(getConceptId(concept)))
            .map((concept, index) => (
              <DiagramPickerConcept
                key={`${getConceptId(concept)}-selected-${index}`}
                concept={concept}
                active={activeConceptIds.has(getConceptId(concept))}
                selected
                onActiveClick={onActiveConceptClick}
              />
            ))}
        </div>
      )}
      <div
        ref={scrollContainerRef}
        className="flex flex-col gap-1.5 pt-2 overflow-y-auto max-h-[calc(100vh-300px)] pr-1 bg-white dark:bg-diagram-surface-raised"
      >
        {resultConcepts
          .filter((concept) => !selectedConceptIds.has(getConceptId(concept)))
          .map((concept, index) => (
            <DiagramPickerConcept
              key={`${getConceptId(concept)}-${index}`}
              concept={concept}
              active={activeConceptIds.has(getConceptId(concept))}
              onActiveClick={onActiveConceptClick}
            />
          ))}

        {data && !hasNextPage && searchConcepts.length === 0 && (
          <span className="text-xs text-card-description py-2">
            {t('NoMatches')}
          </span>
        )}

        <div ref={sentinelRef} className="flex justify-center py-1">
          {isFetchingNextPage && (
            <GovIcon
              name="loader"
              type="components"
              size="s"
              className="animate-spin"
            />
          )}
        </div>
      </div>
    </div>
  );
};
