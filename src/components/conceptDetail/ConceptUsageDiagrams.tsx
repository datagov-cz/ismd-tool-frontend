import { useState } from 'react';
import { GovButton, GovIcon, GovTooltip } from '@gov-design-system-ce/react';
import Link from 'next/link';

import { DiagramConceptPlacement, useGetConceptUsage } from '@/api/generated';

export const ConceptUsageDiagrams = ({
  conceptSlug,
  conceptName,
}: {
  conceptSlug: string;
  conceptName?: string;
}) => {
  const [open, setOpen] = useState(false);
  const diagrams = useGetConceptUsage(conceptSlug);
  const placements = diagrams.data?.data?.placements;
  const conceptIri = diagrams.data?.data?.conceptIri;

  if (placements && placements?.length > 0)
    return (
      <div className="mt-6 rounded-md bg-surface px-4 py-3 text-foreground shadow-subtle">
        <h4>
          <span className="font-bold">Výskyty v diagramech</span> [
          {placements.length}]
        </h4>
        <div className="py-2">
          {!conceptName && (
            <p
              role="alert"
              className="mb-2 text-sm font-bold text-status-error-700"
            >
              Tomuto pojmu chybí název.
            </p>
          )}
          {placements.slice(0, open ? placements.length : 3).map((item) => (
            <ConceptInDiagram
              key={item.diagramId}
              item={item}
              conceptName={conceptName}
              conceptIri={conceptIri}
            />
          ))}
        </div>
        {placements.length > 3 && (
          <GovButton
            size="s"
            expanded
            color="primary"
            type="base"
            onClick={() => setOpen((prev) => !prev)}
          >
            Zobrazit {open ? 'méně' : 'více'}{' '}
            <GovIcon name={open ? 'chevron-up' : 'chevron-down'} />
          </GovButton>
        )}
      </div>
    );
  return null;
};

export const ConceptInDiagram = ({
  item,
  conceptName,
  conceptIri,
}: {
  item: DiagramConceptPlacement;
  conceptName?: string;
  conceptIri?: string;
}) => {
  const diagramHref = `/dictionary/${item.ontologySlug}/diagram/${item.diagramId}`;
  const conceptHref = conceptIri
    ? `${diagramHref}#concept=${encodeURIComponent(conceptIri)}`
    : diagramHref;
  return (
    <div className="border-t border-border-default py-1.5 last:border-b">
      <div className="flex">
        <div className="flex gap-2">
          <GovIcon name="diagram-3" size="xl" className="text-purple" />
          <div>
            <span className="font-bold flex items-center gap-2">
              {item.diagramName}{' '}
              {item.pending && (
                <GovTooltip placement="top">
                  <GovTooltip.Content>
                    <span className="z-1000!">
                      Diagram má u tohoto pojmu změny k materializaci
                    </span>
                  </GovTooltip.Content>
                  <GovTooltip.Trigger>
                    <GovIcon name="clock-history" size="s" color="warning" />
                  </GovTooltip.Trigger>
                </GovTooltip>
              )}
            </span>
            {item.kind === 'NODE' && (
              <>
                {item.broader &&
                  item.broader.length > 0 &&
                  item.broader.map((item) => (
                    <div key={item.iri} className="text-sm">
                      <span className="font-bold text-foreground-muted">
                        {item.conceptName?.cs}
                      </span>{' '}
                      <span className="pt-2">&rarr;</span>{' '}
                      <span className="font-bold">{conceptName ?? '—'}</span>
                    </div>
                  ))}
                {item.exactMatch &&
                  item.exactMatch.length > 0 &&
                  item.exactMatch.map((item) => (
                    <div key={item.iri} className="text-sm">
                      <span className="font-bold text-foreground-muted">
                        {item.conceptName?.cs}
                      </span>{' '}
                      = <span className="font-bold">{conceptName ?? '—'}</span>
                    </div>
                  ))}
              </>
            )}
            {item.kind === 'EDGE' && (
              <>
                {item.domain && item.range && (
                  <div className="text-sm">
                    <span className="font-bold text-foreground-muted">
                      {item.domain.conceptName?.cs}
                    </span>{' '}
                    <span className="pt-2">&rarr;</span>{' '}
                    <span className="font-bold">{conceptName ?? '—'}</span>
                    <span className="pt-2">&rarr;</span>{' '}
                    <span className="font-bold text-foreground-muted">
                      {item.range.conceptName?.cs}
                    </span>
                  </div>
                )}
              </>
            )}
            {item.kind === 'PROPERTY_ROW' && (
              <>
                {item.hostClass && (
                  <div className="text-sm">
                    <span className="font-bold text-foreground-muted">
                      {item.hostClass.conceptName?.cs}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="inline-block size-2 border-l border-b border-secondary rounded-bl-sm" />
                      <span className="font-bold">{conceptName ?? '—'}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        <Link href={conceptHref} className="ml-auto self-center" scroll={false}>
          <GovIcon name="pencil-square" color="primary" />
        </Link>
      </div>
    </div>
  );
};
