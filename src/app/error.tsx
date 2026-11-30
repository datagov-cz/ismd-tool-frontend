'use client';

import { GovButton } from '@gov-design-system-ce/react';
import { useTranslations } from 'next-intl';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations('Errors');

  return (
    <main
      role="alert"
      className="flex flex-1 flex-col items-center justify-center gap-2"
    >
      <h1 className="text-2xl">{t('LoadFailed')}</h1>
      <GovButton size="m" type="solid" color="primary" onClick={reset}>
        {t('Retry')}
      </GovButton>
    </main>
  );
}
