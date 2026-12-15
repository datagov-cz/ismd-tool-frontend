import { useEffect, useRef, useState } from 'react';
import { GovIcon } from '@gov-design-system-ce/react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { toast } from 'react-toastify';

import { normalizeBasePath } from '@/lib/basePath';
import { DownloadDialog } from '../../dictionaryDetail/DownloadDialog';

import { CardIconButton } from './CardIconButton';
import { CardStat } from './CardStat';

export type DictionaryCardProps = {
  title: string;
  titleTranslations?: Record<string, string>;
  link: string;
  text?: string;
  textTranslations?: Record<string, string>;
  modified?: Date;
  concepts: number;
  isPublished?: boolean;
  ontologySlug?: string;
} & (
  | { type: 'ISMD'; id: number; ontologyIRI?: never }
  | { type: 'NKD'; ontologyIRI: string; id?: never }
);

const TruncatedText = ({ text }: { text: string }) => {
  const t = useTranslations('Term');
  const [expanded, setExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    setIsTruncated(el.scrollHeight > el.clientHeight);
  }, [text]);

  return (
    <p className={`text-sm text-card-description ${!expanded ? 'flex' : ''}`}>
      <span ref={textRef} className={!expanded ? 'line-clamp-1' : ''}>
        {text}
      </span>
      {(isTruncated || expanded) && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
          className="ml-1 text-accent hover:underline text-xs font-medium shrink-0"
        >
          {expanded ? t('ShowLess') : t('ShowMore')}
        </button>
      )}
    </p>
  );
};

export const getPreferredTranslation = (
  translations?: Record<string, string>,
): string | undefined =>
  translations?.cs || translations?.sk || translations?.en;

export const DictionaryCard = ({
  title,
  titleTranslations,
  link,
  text,
  textTranslations,
  modified,
  concepts,
  id,
  type,
  ontologyIRI,
  isPublished,
  ontologySlug,
}: DictionaryCardProps) => {
  const [openDownload, setOpenDownload] = useState(false);
  const t = useTranslations('DictionaryDetail.Main.ControlPanel');
  const displayedTitle = getPreferredTranslation(titleTranslations) || title;
  const displayedText = getPreferredTranslation(textTranslations) || text;

  const handleCopyLink = async () => {
    try {
      const basePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);
      await navigator.clipboard.writeText(
        new URL(`${basePath}${link}`, window.location.origin).href,
      );
      toast(t('LinkCopied'), { type: 'success' });
    } catch {
      toast(t('LinkCopyFailed'), { type: 'error' });
    }
  };
  return (
    <div className="rounded-xl border border-border-default overflow-hidden shadow-subtle flex flex-col">
      <Link
        href={link}
        className="grow min-w-0 px-3 py-2 flex gap-2 transition-shadow duration-200 hover:shadow-md cursor-pointer bg-surface text-foreground"
      >
        <GovIcon
          name={type === 'NKD' || isPublished ? 'journal-text' : 'journals'}
          type="components"
          size="m"
          color={type === 'NKD' || isPublished ? 'success' : 'warning'}
          className="mt-0.5!"
        />
        <span className="min-w-0 flex-1">
          <p className="font-medium text-accent text-base break-words">
            {displayedTitle}
          </p>
          {displayedText && <TruncatedText text={displayedText} />}
        </span>
      </Link>

      <div className="flex justify-between bg-surface-muted pl-9 pr-4 py-0.5">
        <div className="min-w-0 flex flex-1 flex-wrap gap-3 items-center">
          {concepts > 0 && <CardStat label={t('Concepts')} value={concepts} />}
          {concepts > 0 && modified && <span className="bg-link h-3 w-px" />}
          {modified && (
            <CardStat
              label={t('Updated')}
              value={modified?.toLocaleDateString('CS')}
            />
          )}
        </div>
        <div className="shrink-0 flex gap-2 items-center">
          <CardIconButton icon="link" onClick={handleCopyLink} />
          <CardIconButton
            icon="download"
            onClick={() => setOpenDownload(true)}
          />
        </div>
      </div>

      <DownloadDialog
        {...(type === 'ISMD'
          ? {
              type,
              ontologyID: id,
              ontologySlug: ontologySlug ?? getOntologySlug(link),
            }
          : { type, ontologyIRI })}
        open={openDownload}
        onClose={() => setOpenDownload(false)}
        ontologyName={displayedTitle.replace(/[ ]/g, '-').toLowerCase()}
      />
    </div>
  );
};

const getOntologySlug = (link: string) => {
  const match = link.match(/^\/dictionary\/([^/?#]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : undefined;
};
