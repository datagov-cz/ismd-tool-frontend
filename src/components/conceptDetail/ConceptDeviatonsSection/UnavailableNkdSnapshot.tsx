import { GovButton, GovIcon } from '@gov-design-system-ce/react';
import { useTranslations } from 'next-intl';
import { toast } from 'react-toastify';

import {
  LinkSnapshotDto,
  LinkSnapshotDtoAvailableActionsItem,
  useRemoveLocalCopy,
} from '@/api/generated';
import { useQueryInvalidator } from '@/hooks/useQueryInvalidator';
import { getErrorMessage } from '@/utils/getErrorMessage';

export const UnavailableNkdSnapshot = ({
  snapshot,
  conceptId,
  conceptSlug,
  ontologySlug,
  canManage,
}: {
  snapshot: LinkSnapshotDto;
  conceptId: number;
  conceptSlug: string;
  ontologySlug?: string;
  canManage: boolean;
}) => {
  const t = useTranslations('ConceptDeviations');
  const tError = useTranslations('Errors');
  const mutation = useRemoveLocalCopy();
  const invalidator = useQueryInvalidator();
  const canRemove =
    canManage &&
    snapshot.availableActions?.includes(
      LinkSnapshotDtoAvailableActionsItem.REMOVE,
    ) &&
    snapshot.snapshotId !== undefined;

  const handleRemove = () => {
    if (snapshot.snapshotId === undefined) return;

    mutation.mutate(
      { conceptId, snapshotId: snapshot.snapshotId },
      {
        onSuccess: () => {
          void Promise.all([
            invalidator.invalidateConcept(decodeURIComponent(conceptSlug)),
            ontologySlug ? invalidator.invalidateOntology(ontologySlug) : null,
          ]);
        },
        onError: (error) => {
          console.error('Failed to remove NKD local copy', error);
          toast(getErrorMessage(error, tError), {
            position: 'bottom-right',
            type: 'error',
          });
        },
      },
    );
  };

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-status-warning-600 bg-status-warning-100 px-4 py-3 shadow-subtle">
      <div>
        <p className="font-bold">{t('NkdConceptNotFoundTitle')}</p>
        <p className="text-sm">
          {t('NkdConceptNotFoundDescription', {
            concept:
              snapshot.nkdConcept?.label || snapshot.nkdConcept?.iri || '',
          })}
        </p>
      </div>
      {canRemove && (
        <GovButton
          type="outlined"
          color="primary"
          size="s"
          disabled={mutation.isPending}
          onClick={handleRemove}
          iconStart={<GovIcon name="trash" />}
        >
          {mutation.isPending ? t('Removing') : t('RemoveLocalCopy')}
        </GovButton>
      )}
    </div>
  );
};
