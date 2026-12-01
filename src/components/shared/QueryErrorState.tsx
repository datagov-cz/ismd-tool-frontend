'use client';

import { GovButton } from '@gov-design-system-ce/react';
import { useTranslations } from 'next-intl';

import { getErrorMessage, isNotFoundError } from '@/utils/getErrorMessage';

import { NotFoundState } from './NotFoundState';

interface Props {
  error: unknown;
  notFoundTitle: string;
  backLabel: string;
  isRetrying: boolean;
  onRetry: () => void;
}

/** For a detail query that has no data to show: 404 → not found, anything else → message + retry. */
export const QueryErrorState = ({
  error,
  notFoundTitle,
  backLabel,
  isRetrying,
  onRetry,
}: Props) => {
  const t = useTranslations('Errors');

  if (!error || isNotFoundError(error)) {
    return <NotFoundState title={notFoundTitle} backLabel={backLabel} />;
  }

  return (
    <div
      role="alert"
      className="w-full h-full flex items-center justify-center flex-1 flex-col gap-2"
    >
      <h1 className="text-2xl">{t('LoadFailed')}</h1>
      <p>{getErrorMessage(error, t)}</p>
      <GovButton
        size="m"
        type="solid"
        color="primary"
        disabled={isRetrying}
        onClick={onRetry}
      >
        {t('Retry')}
      </GovButton>
    </div>
  );
};
