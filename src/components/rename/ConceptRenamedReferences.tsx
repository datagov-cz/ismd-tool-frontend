'use client';

import { useTranslations } from 'next-intl';

import { useRenamedReferences } from '@/api/generated';
import { useCurrentUser } from '@/components/contexts/CurrentUserProvider';

import { DismissibleRenameMessage } from './DismissibleRenameMessage';
import {
  RenamedReferenceText,
  useRenamedReferenceField,
} from './RenamedReferenceText';

/**
 * Concept detail: this concept's references to renamed concepts, each under the field that holds it. Shares the
 * vocabulary's query (same key as the banner). Signed-in only.
 */
export const ConceptRenamedReferences = ({
  ontologySlug,
  conceptIri,
  className,
}: {
  ontologySlug: string;
  conceptIri: string;
  className?: string;
}) => {
  const t = useTranslations('RenameNotification.ConceptSection');
  const field = useRenamedReferenceField();
  const { isLoggedIn } = useCurrentUser();
  const { data } = useRenamedReferences(encodeURIComponent(ontologySlug), {
    query: { enabled: isLoggedIn && !!ontologySlug },
  });
  const references = (data?.data ?? []).filter(
    (reference) => reference.referrerIri === conceptIri,
  );
  if (references.length === 0) return null;

  return (
    <DismissibleRenameMessage
      key={JSON.stringify([
        conceptIri,
        references
          .map((r) => [r.property, r.oldIri, r.currentIri, r.status])
          .sort(),
      ])}
      className={className}
    >
      <div className="flex flex-col gap-2">
        <span className="font-medium">{t('Title')}</span>
        <ul className="flex flex-col gap-2">
          {references.map((reference) => (
            <li key={`${reference.property}|${reference.oldIri}`}>
              <span className="block text-xs font-medium text-card-description">
                {field(reference.property)}
              </span>
              <RenamedReferenceText reference={reference} />
            </li>
          ))}
        </ul>
      </div>
    </DismissibleRenameMessage>
  );
};
