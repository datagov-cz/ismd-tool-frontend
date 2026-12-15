'use client';

import { ReactNode, useState } from 'react';
import { GovButton, GovIcon, GovMessage } from '@gov-design-system-ce/react';
import { useTranslations } from 'next-intl';

export const DismissibleRenameMessage = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  const t = useTranslations('RenameNotification');
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className={className}>
      <GovMessage
        color="warning"
        type="subtle"
        icon={<GovIcon type="components" name="info-circle" />}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1" role="status">
            {children}
          </div>
          <GovButton
            type="base"
            color="neutral"
            size="s"
            aria-label={t('Dismiss')}
            title={t('Dismiss')}
            onClick={() => setDismissed(true)}
            iconStart={<GovIcon type="components" name="x-lg" size="s" />}
          />
        </div>
      </GovMessage>
    </div>
  );
};
