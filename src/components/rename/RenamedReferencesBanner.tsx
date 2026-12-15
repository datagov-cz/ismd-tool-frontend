'use client';

import { useState } from 'react';
import { GovButton } from '@gov-design-system-ce/react';
import { useTranslations } from 'next-intl';

import { useRenamedReferences } from '@/api/generated';
import { useCurrentUser } from '@/components/contexts/CurrentUserProvider';

import { DismissibleRenameMessage } from './DismissibleRenameMessage';
import {
  RenamedReferenceText,
  useRenamedReferenceField,
} from './RenamedReferenceText';

/** Vocabulary detail: how many of its references point at renamed concepts; the list on demand. Signed-in only. */
export const RenamedReferencesBanner = ({ slug }: { slug: string }) => {
  const t = useTranslations('RenameNotification.Banner');
  const field = useRenamedReferenceField();
  const { isLoggedIn } = useCurrentUser();
  const [expanded, setExpanded] = useState(false);
  const { data } = useRenamedReferences(encodeURIComponent(slug), {
    query: { enabled: isLoggedIn },
  });
  const references = data?.data ?? [];
  if (references.length === 0) return null;

  return (
    <DismissibleRenameMessage
      key={JSON.stringify([
        slug,
        references
          .map((r) => [
            r.referrerIri,
            r.property,
            r.oldIri,
            r.currentIri,
            r.status,
          ])
          .sort(),
      ])}
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <span>{t('Summary', { count: references.length })}</span>
          <GovButton
            type="base"
            color="primary"
            size="s"
            onClick={() => setExpanded((open) => !open)}
          >
            {t(expanded ? 'Hide' : 'Show')}
          </GovButton>
        </div>
        {expanded && (
          <ul className="flex flex-col gap-2">
            {references.map((reference) => (
              <li
                key={`${reference.referrerIri}|${reference.property}|${reference.oldIri}`}
              >
                <span className="block text-xs font-medium text-card-description">
                  {reference.referrerName ?? reference.referrerIri} ·{' '}
                  {field(reference.property)}
                </span>
                <RenamedReferenceText reference={reference} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </DismissibleRenameMessage>
  );
};
