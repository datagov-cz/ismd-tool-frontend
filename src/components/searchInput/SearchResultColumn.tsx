'use client';

import { GovButton } from '@gov-design-system-ce/react';
import { useTranslations } from 'next-intl';

import {
  SearchResultDto,
  SearchSource,
  SearchType,
  useSearch,
} from '@/api/generated';

import { SearchResultItem } from './SearchResultItem';

const SEARCH_LIMIT = 20;
const SUGGESTION_LIMIT = 5;

function getSuggestions(results: SearchResultDto[], query: string) {
  const term = query.trim().toLowerCase();
  const rank = ({ label }: SearchResultDto) => {
    const name = label?.trim().toLowerCase();
    if (name === term) return 0;
    if (name?.startsWith(term)) return 1;
    return 2;
  };

  return [...results]
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, SUGGESTION_LIMIT);
}

type Props = {
  type: keyof typeof TYPE_CONFIG;
  source?: SearchSource;
  moreHref: string;
  onClose?: () => void;
  query: string;
};

const TYPE_CONFIG = {
  [SearchType.ONTOLOGY]: {
    titleKey: 'Ontologies',
    totalKey: 'totalOntologies',
    emptyKey: 'NoOntologies',
    hrefPrefix: '/dictionary',
  },
  [SearchType.CONCEPT]: {
    titleKey: 'Concepts',
    totalKey: 'totalConcepts',
    emptyKey: 'NoConcepts',
    hrefPrefix: '/concept',
  },
  [SearchType.DIAGRAM]: {
    titleKey: 'Diagrams',
    totalKey: 'totalDiagrams',
    emptyKey: 'NoDiagrams',
    hrefPrefix: '/dictionary',
  },
} as const;

export const SearchResultColumn = ({
  type,
  source,
  moreHref,
  onClose,
  query,
}: Props) => {
  const t = useTranslations('Search');
  const config = TYPE_CONFIG[type];
  // A shared page can contain only dictionaries, leaving no room for concepts.
  const { data, isLoading, isError } = useSearch({
    q: query,
    type,
    source,
    limit: SEARCH_LIMIT,
  });
  const results = data?.data?.results ?? [];
  const items = getSuggestions(results, query);
  const total = data?.data?.[config.totalKey];
  const remaining = Math.max(total ?? 0, results.length) - items.length;

  const getItemHref = (item: SearchResultDto) => {
    if (type === SearchType.DIAGRAM) {
      return `/dictionary/${item.slug}/diagram/${item.diagramId}`;
    }
    if (item.source === 'ISMD') return `${config.hrefPrefix}/${item.slug}`;
    if (item.source === 'NKD') {
      return `${config.hrefPrefix}/nkd?iri=${encodeURIComponent(item.iri || '')}`;
    }
    return `${config.hrefPrefix}/${item.iri}`;
  };

  return (
    <div className="p-4">
      <p className="text-sm font-semibold text-foreground-muted mb-3">
        {t(config.titleKey)}
      </p>

      {isLoading || isError ? (
        <p role="status" className="text-xs text-foreground-subtle">
          {t(isLoading ? 'Loading' : 'LoadFailed')}
        </p>
      ) : items.length > 0 ? (
        <>
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={`${item.source}:${item.iri}`}>
                <SearchResultItem
                  type={type}
                  label={item.label || ''}
                  isPublished={item.isPublished}
                  query={query}
                  href={getItemHref(item)}
                  onClose={onClose}
                  conceptType={item.conceptType}
                />
              </li>
            ))}
          </ul>

          {remaining > 0 && (
            <div className="w-full flex items-center justify-center mt-2">
              <GovButton
                href={moreHref}
                color="primary"
                size="s"
                type="base"
                onClick={onClose}
              >
                {t('More')} ({remaining})
              </GovButton>
            </div>
          )}
        </>
      ) : (
        <p className="text-xs text-foreground-subtle italic">
          {t(config.emptyKey)}
        </p>
      )}
    </div>
  );
};
