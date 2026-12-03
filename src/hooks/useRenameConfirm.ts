import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'react-toastify';

import type {
  ApiResponseDtoRenameImpactDto,
  RenameImpactDto,
} from '@/api/generated';
import { getErrorMessage, isNotFoundError } from '@/utils/getErrorMessage';

import { useIsOnline } from './useIsOnline';

type Names = Record<string, string | undefined>;

const sameNames = (a: Names, b: Names) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every(
    (key) => (a[key] ?? '').trim() === (b[key] ?? '').trim(),
  );
};

export const hasReferences = (impact: RenameImpactDto) =>
  impact.ismd.length > 0 || impact.nkdReferences > 0;

/**
 * Pre-save rename check: when the names change, asks the backend what the save would leave pointing at old IRIs.
 * Saves straight away when the IRI stays, nothing refers to it, or the client is offline (the check needs the
 * server; the save is queued as before). Otherwise holds the save until the user confirms the dialog.
 */
export const useRenameConfirm = () => {
  const tError = useTranslations('Errors');
  const isOnline = useIsOnline();
  const [checking, setChecking] = useState(false);
  const [pending, setPending] = useState<{
    impact: RenameImpactDto;
    save: () => void;
  } | null>(null);

  const confirmRename = async ({
    names,
    currentNames,
    check,
    save,
  }: {
    names: Names;
    currentNames: Names;
    check: () => Promise<ApiResponseDtoRenameImpactDto>;
    save: () => void;
  }) => {
    if (!isOnline || sameNames(names, currentNames)) {
      save();
      return;
    }
    setChecking(true);
    try {
      const impact = (await check()).data;
      if (!impact || !impact.renamed || !hasReferences(impact)) {
        save();
        return;
      }
      setPending({ impact, save });
    } catch (error) {
      // 404: a backend without the check, or a concept already gone; the save itself reports the latter.
      if (isNotFoundError(error)) {
        save();
        return;
      }
      toast.error(getErrorMessage(error, tError));
    } finally {
      setChecking(false);
    }
  };

  return {
    confirmRename,
    checking,
    dialog: {
      impact: pending?.impact,
      open: pending !== null,
      onConfirm: () => {
        pending?.save();
        setPending(null);
      },
      onClose: () => setPending(null),
    },
  };
};
