'use client';

import { GovButton, GovIcon } from '@gov-design-system-ce/react';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';

import { SearchSource, SearchType } from '@/api/generated';
import { MIN_SEARCH_QUERY_LENGTH } from '@/lib/constants';
import { CircularLoader } from '../shared/CircularLoader';

import { SearchResultColumn } from './SearchResultColumn';

const COLUMN_TYPES = [
  SearchType.ONTOLOGY,
  SearchType.CONCEPT,
  SearchType.DIAGRAM,
] as const;

type Props = {
  type?: SearchType;
  source?: SearchSource;
  query: string;
  onClose?: () => void;
  loading?: boolean;
};

export const SearchResultsPopover = ({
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

  const handleDetailSearch = (searchType?: SearchType) =>
    `${base}/search?q=${encodeURIComponent(query)}${searchType ? `&type=${searchType}` : ''}${source ? `&source=${source}` : ''}`;

  const columns = COLUMN_TYPES.filter((column) => !type || column === type);

  return (
    <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-surface border border-border-default rounded-lg shadow-lg">
      <div
        className={clsx(
          'grid divide-x divide-border-default',
          type ? 'grid-cols-1' : 'grid-cols-3',
        )}
      >
        {columns.map((column) => (
          <SearchResultColumn
            key={column}
            type={column}
            source={source}
            moreHref={handleDetailSearch(column)}
            query={query}
            onClose={onClose}
          />
        ))}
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
