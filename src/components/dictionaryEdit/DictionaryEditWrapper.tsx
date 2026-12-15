'use client';

import { useTranslations } from 'next-intl';

import { useGetOntologyDetail } from '@/api/generated';
import { getPreferredTranslation } from '@/components/shared/DictionaryCard/DictionaryCard';
import { usePageTitle } from '@/hooks/usePageTitle';
import { isQueryLoading } from '@/lib/query';
import { PageLoader } from '../shared/PageLoader';
import { QueryErrorState } from '../shared/QueryErrorState';

import { DictionaryEditForm } from './DictionaryEditForm';

export const DictionaryEditWrapper = ({ slug }: { slug: string }) => {
  const t = useTranslations('DictionaryDetail');
  const ontology = useGetOntologyDetail(encodeURIComponent(slug));
  const ontologyDetail = ontology.data?.data?.ontologyDetail;
  const ontologyMetadata = ontology.data?.data?.ontologyMetadata;
  usePageTitle(
    'Úprava slovníku',
    getPreferredTranslation(ontologyDetail?.název),
  );

  if (isQueryLoading(ontology)) {
    return <PageLoader />;
  }

  if (!ontologyDetail || !ontologyMetadata?.id) {
    return (
      <QueryErrorState
        error={ontology.error}
        notFoundTitle={t('NotFound')}
        backLabel={t('Back')}
        isRetrying={ontology.isFetching}
        onRetry={() => void ontology.refetch()}
      />
    );
  }

  return (
    <DictionaryEditForm
      key={ontologyMetadata.id}
      ontologySlug={slug}
      ontologyID={ontologyMetadata.id}
      metadata={ontologyMetadata}
      detail={ontologyDetail}
    />
  );
};
