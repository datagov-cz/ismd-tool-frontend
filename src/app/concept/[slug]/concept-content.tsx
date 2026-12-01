'use client';

import { useTranslations } from 'next-intl';

import { useGetConceptDetail } from '@/api/generated';
import { ConceptDatasetsList } from '@/components/conceptDetail/ConceptDatasetsList';
import { ConceptHeader } from '@/components/conceptDetail/ConceptHeader';
import { ConceptLayout } from '@/components/conceptDetail/ConceptLayout';
import { ConceptUsageDiagrams } from '@/components/conceptDetail/ConceptUsageDiagrams';
import { buildRelation } from '@/components/conceptDetail/lib/buildRelation';
import { OtherOntologyConcepts } from '@/components/conceptDetail/OtherOntologyConcepts';
import { useCurrentUser } from '@/components/contexts/CurrentUserProvider';
import { CommentSidebox } from '@/components/dictionaryDetail/CommentSidebox';
import { PageLoader } from '@/components/shared/PageLoader';
import { QueryErrorState } from '@/components/shared/QueryErrorState';
import { usePageTitle } from '@/hooks/usePageTitle';
import { isQueryLoading } from '@/lib/query';
import { extractOntologyFromUrl } from '@/utils/conceptDetailUtils';

interface Props {
  slug: string;
}

export const ConceptContent = ({ slug }: Props) => {
  const concept = useGetConceptDetail(slug);
  const { user, isAdmin } = useCurrentUser();
  const t = useTranslations('ConceptDetail.Main.ControlPanel');
  const conceptDetail = concept.data?.data?.conceptDetail;
  const conceptName = [
    conceptDetail?.název?.cs,
    conceptDetail?.název?.sk,
    conceptDetail?.název?.en,
  ].find((name) => name?.trim());
  usePageTitle('Pojem', conceptName);

  if (isQueryLoading(concept)) {
    return <PageLoader />;
  }

  if (!concept.data) {
    return (
      <QueryErrorState
        error={concept.error}
        notFoundTitle={t('NotFound')}
        backLabel={t('Back')}
        isRetrying={concept.isFetching}
        onRetry={() => void concept.refetch()}
      />
    );
  }

  const conceptMetadata = concept.data.data?.conceptMetadata;
  if (!conceptDetail || !conceptMetadata) return null;

  const ontology = extractOntologyFromUrl(conceptMetadata.graphName || '');
  const conceptType = conceptMetadata.conceptType as
    | 'TRIDA'
    | 'VLASTNOST'
    | 'VZTAH'
    | undefined;

  return (
    <>
      <ConceptHeader
        ontology={ontology}
        conceptDetail={conceptDetail}
        conceptId={conceptMetadata.id}
        commentsCount={conceptMetadata.comments?.length ?? 0}
        loggedIn={!!user?.userId}
        editAllowed={conceptMetadata.user?.userId === user?.userId || isAdmin}
        source={'ISMD'}
        slug={slug}
        conceptType={conceptMetadata.conceptType}
        ontologySlug={conceptMetadata.ontologySlug}
        relation={
          conceptMetadata.conceptType === 'VZTAH'
            ? buildRelation(conceptDetail, slug)
            : undefined
        }
        sourceTag={conceptMetadata.sourceTag}
      />

      <ConceptLayout
        conceptDetail={conceptDetail}
        conceptType={conceptType}
        source="ISMD"
        slug={slug}
        isOwnerLoggedIn={
          conceptMetadata.user?.userId === user?.userId || isAdmin
        }
        ontologyIri={conceptMetadata.graphName || ''}
        ontologySlug={conceptMetadata.ontologySlug || ''}
        deviations={concept.data.data?.publishedConceptDeviationModel}
        conceptId={conceptMetadata.id}
        linkSnapshots={concept.data.data?.linkSnapshots?.filter(
          (item) => item.owningConceptId === conceptMetadata.id,
        )}
      >
        <ConceptDatasetsList conceptIri={conceptDetail.iri} />
        <ConceptUsageDiagrams conceptSlug={slug} conceptName={conceptName} />
        <OtherOntologyConcepts
          ontology={conceptMetadata.graphName || ''}
          source="ISMD"
        />
      </ConceptLayout>

      {user?.userId && (
        <CommentSidebox
          conceptIRI={conceptDetail.iri}
          comments={conceptMetadata.comments}
          refetch={() => concept.refetch()}
          userId={user?.userId}
        />
      )}
    </>
  );
};
