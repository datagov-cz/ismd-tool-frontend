'use client';

import { GovButton, GovIcon } from '@gov-design-system-ce/react';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';

import { SearchResponseDto, SearchSource, SearchType } from '@/api/generated';
import { MIN_SEARCH_QUERY_LENGTH } from '@/lib/constants';
import { CircularLoader } from '../shared/CircularLoader';

import { SearchResultColumn } from './SearchResultColumn';

type Props = {
  data?: SearchResponseDto;
  type?: SearchType;
  source?: SearchSource;
  query: string;
  onClose?: () => void;
  loading?: boolean;
};

export const SearchResultsPopover = ({
  data,
  query,
  onClose,
  type,
  source,
  loading,
}: Props) => {
  const t = useTranslations('Search');

  const base = process.env.NEXT_PUBLIC_BASE_PATH;

  if (query.trim().length < MIN_SEARCH_QUERY_LENGTH) {
    return (
      <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-surface border border-border-default rounded-lg shadow-lg p-10 text-status-error-600">
        {t('ShortQuery', { min: MIN_SEARCH_QUERY_LENGTH })}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-surface border border-border-default rounded-lg shadow-lg">
        <CircularLoader />
      </div>
    );
  }

  const ontologies = data?.results?.filter((r) => r.type === 'ONTOLOGY') ?? [];
  const concepts = data?.results?.filter((r) => r.type === 'CONCEPT') ?? [];
  const diagrams = data?.results?.filter((r) => r.type === 'DIAGRAM') ?? [];

  const handleDetailSearch = (searchType?: SearchType) =>
    `${base}/search?q=${encodeURIComponent(query)}${searchType ? `&type=${searchType}` : ''}${source ? `&source=${source}` : ''}`;

  const showOntologies = !type || type === SearchType.ONTOLOGY;
  const showConcepts = !type || type === SearchType.CONCEPT;
  const showDiagrams = !type || type === SearchType.DIAGRAM;

  return (
    <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-surface border border-border-default rounded-lg shadow-lg">
      <div
        className={clsx(
          'grid divide-x divide-border-default',
          type ? 'grid-cols-1' : 'grid-cols-3',
        )}
      >
        {showOntologies && (
          <SearchResultColumn
            type={SearchType.ONTOLOGY}
            items={ontologies}
            remaining={
              ontologies.length > 0 && data?.totalOntologies
                ? data?.totalOntologies - ontologies.length
                : undefined
            }
            moreHref={handleDetailSearch(SearchType.ONTOLOGY)}
            query={query}
            onClose={onClose}
          />
        )}

        {showConcepts && (
          <SearchResultColumn
            type={SearchType.CONCEPT}
            items={concepts}
            remaining={
              concepts.length > 0 && data?.totalConcepts
                ? data?.totalConcepts - concepts.length
                : undefined
            }
            moreHref={handleDetailSearch(SearchType.CONCEPT)}
            query={query}
            onClose={onClose}
          />
        )}

        {showDiagrams && (
          <SearchResultColumn
            type={SearchType.DIAGRAM}
            items={diagrams}
            remaining={
              diagrams.length > 0 && data?.totalDiagrams
                ? data.totalDiagrams - diagrams.length
                : undefined
            }
            moreHref={handleDetailSearch(SearchType.DIAGRAM)}
            query={query}
            onClose={onClose}
          />
        )}
      </div>

      <div className="border-t border-border-default py-3 flex justify-center">
        <GovButton
          type="solid"
          color="primary"
          size="s"
          href={handleDetailSearch(type)}
          onClick={onClose}
        >
          {t('DetailSearch')}
          <GovIcon type="components" name="search" size="s" />
        </GovButton>
      </div>
    </div>
  );
};
