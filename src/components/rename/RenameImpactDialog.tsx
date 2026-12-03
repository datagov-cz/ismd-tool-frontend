'use client';

import { GovButton, GovDialog, GovIcon } from '@gov-design-system-ce/react';
import { useTranslations } from 'next-intl';

import type { RenameImpactDto } from '@/api/generated';

/** Asks before a rename that leaves references from other vocabularies or NKD on the old IRI. Information only. */
export const RenameImpactDialog = ({
  kind,
  name,
  impact,
  open,
  onConfirm,
  onClose,
}: {
  kind: 'concept' | 'vocabulary';
  name: string;
  impact?: RenameImpactDto;
  open: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) => {
  const t = useTranslations('RenameNotification.Dialog');
  if (!impact) return null;

  const referrers = impact.ismd.reduce(
    (sum, vocabulary) => sum + vocabulary.references,
    0,
  );
  const isConcept = kind === 'concept';

  return (
    <GovDialog
      open={open}
      onClose={onClose}
      className="fixed z-100 [&_dialog]:max-w-2xl!"
      title={
        <h2 className="flex items-center gap-3">
          <GovIcon name="exclamation-triangle" color="warning" size="xl" />
          {t(isConcept ? 'ConceptTitle' : 'VocabularyTitle')}
        </h2>
      }
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <GovButton type="outlined" color="primary" onClick={onClose}>
            {t('Cancel')}
          </GovButton>
          <GovButton type="solid" color="primary" onClick={onConfirm}>
            {t('Confirm')}
          </GovButton>
        </div>
      }
    >
      <div className="flex max-h-[55vh] flex-col gap-4 overflow-y-auto pr-1">
        <div className="flex flex-col gap-1">
          <p>
            {isConcept
              ? t('ConceptIriChange', { name })
              : t('VocabularyIriChange', { name, count: impact.movedConcepts })}
          </p>
          <p className="break-all font-mono text-sm">
            {impact.oldIri} → {impact.newIri}
          </p>
        </div>

        {impact.ismd.length > 0 && (
          <div className="flex flex-col gap-2">
            <p>
              {t(isConcept ? 'ConceptReferencedBy' : 'VocabularyReferencedBy', {
                count: referrers,
                vocabularies: impact.ismd.length,
              })}
            </p>
            <ul className="divide-y divide-border-grey rounded-md border border-gray-border/50">
              {impact.ismd.map((vocabulary) => (
                <li key={vocabulary.graphName} className="px-3 py-2">
                  {t('VocabularyItem', {
                    name: vocabulary.name ?? vocabulary.graphName,
                    count: vocabulary.references,
                  })}
                </li>
              ))}
            </ul>
            <p>{t('ReferencesStay')}</p>
          </div>
        )}

        {impact.nkdReferences > 0 && (
          <p>
            {t(impact.ismd.length > 0 ? 'NkdAlso' : 'NkdOnly', {
              count: impact.nkdReferences,
            })}
          </p>
        )}
        {!impact.nkdAnswered && <p>{t('NkdUnverified')}</p>}
      </div>
    </GovDialog>
  );
};
