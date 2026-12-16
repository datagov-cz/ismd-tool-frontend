import { useTranslations } from 'next-intl';
import ReactMarkdown from 'react-markdown';

import { useHintFile } from '../../hooks/useHintData';

export function DetailPanel({ path }: { path: string }) {
  const t = useTranslations('Header.Hintbox');
  const { data: content, isPending } = useHintFile(path);

  return (
    <div className="flex flex-col h-full border-t border-border-default">
      <div className="overflow-y-auto flex-1">
        <div className="prose prose-sm prose-h1:my-4 prose-h2:my-3 prose-h3:my-3 prose-p:my-2 prose-ul:my-2 prose-ol:my-2 max-w-none dark:prose-invert px-2">
          {isPending ? (
            <p className="text-foreground-subtle animate-pulse">
              {t('Loading')}
            </p>
          ) : content?.trim() ? (
            <ReactMarkdown>{content}</ReactMarkdown>
          ) : (
            <p className="text-foreground-subtle">
              {content === undefined ? t('LoadError') : t('Empty')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
