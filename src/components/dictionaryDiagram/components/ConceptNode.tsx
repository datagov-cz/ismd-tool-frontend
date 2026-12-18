import { useEffect, useMemo, useRef, useState } from 'react';
import {
  GovButton,
  GovIcon,
  GovTag,
  GovTooltip,
} from '@gov-design-system-ce/react';
import {
  Handle,
  type NodeProps,
  NodeToolbar,
  Position,
  useEdges,
  useNodes,
} from '@xyflow/react';
import clsx from 'clsx';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import {
  getConceptId,
  getConceptLabel,
  getConceptOntologyName,
} from '../model/concept';
import type {
  ConceptFlowEdge,
  ConceptFlowNode,
  ConceptNodeData,
  DiagramProperty,
} from '../model/diagram';

import { useDiagramDispatch } from './diagramDispatchContext';
import { useCanEditDiagram } from './diagramEditContext';
import { usePendingChanges } from './pendingChangesContext';

const StaleConceptLabel = () => {
  const t = useTranslations('DictionaryDiagram.Node');
  return (
    <>
      {' - '}
      <GovTooltip placement="top">
        <GovTooltip.Content>
          <span className="z-2000!">{t('RemovedDescription')}</span>
        </GovTooltip.Content>
        <GovTooltip.Trigger>
          <span className="cursor-help">{t('RemovedSuffix')}</span>
        </GovTooltip.Trigger>
      </GovTooltip>
    </>
  );
};

const PropertyLabel = ({ property }: { property: DiagramProperty }) => {
  const t = useTranslations('DictionaryDiagram.Node');
  const label = getConceptLabel(property) ?? property.iri;
  if (property.stale)
    return (
      <>
        {label} - {t('RemovedSuffix')}
      </>
    );
  if (!property.referenceOnly) return label;

  const description = [
    getConceptOntologyName(property),
    property.unavailable ? t('PropertyUnavailable') : t('PropertyReference'),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <span title={description}>
      <GovIcon name="link" size="xs" className="mr-1 align-middle" />
      {label}
      <span className="sr-only"> {description}</span>
    </span>
  );
};

export const ConceptNode = ({
  id,
  data,
  selected,
}: NodeProps<ConceptFlowNode>) => {
  const { concept, vlastnosti } = data;
  const pendingConceptIds = usePendingChanges();
  const t = useTranslations('DictionaryDiagram.Node');
  const conceptHasPendingChange = pendingConceptIds.has(getConceptId(concept));
  const [openDetail, setOpenDetail] = useState(false);
  const propertiesCollapsed = data.propertiesCollapsed !== false;

  return (
    <div
      id={concept.iri}
      className={clsx(
        'border rounded-md bg-white dark:bg-diagram-surface w-full min-w-50 max-w-50 shadow-subtle group relative',
        concept.stale
          ? 'border-status-error-600 ring-2 ring-status-error-100'
          : selected
            ? 'border-blue-primary'
            : conceptHasPendingChange
              ? 'border-status-warning-600 ring-2 ring-status-warning-200'
              : 'border-gray-border/50',
      )}
    >
      <ConceptNodeDetail
        nodeId={id}
        data={data}
        open={openDetail}
        onClose={() => setOpenDetail(false)}
      />
      <Handle type="source" position={Position.Top} />

      <div className="flex items-center gap-1.5 px-2.5 py-2 group-hover:bg-primary-subtlest dark:group-hover:bg-diagram-surface-raised justify-between rounded-t-md">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-1">
            <span
              className={clsx(
                'font-medium text-sm leading-none',
                concept.stale
                  ? 'text-status-error-700'
                  : 'text-dark-blue-subtle dark:text-white',
              )}
            >
              {getConceptLabel(concept)}
              {concept.stale && <StaleConceptLabel />}
            </span>
            {data.readOnly && (
              <GovTag
                type="subtle"
                size="xs"
                color="warning"
                className="min-h-4! px-1! py-0!"
              >
                <span className="text-2xs font-bold leading-none">
                  {data.foreignOntologyName ?? t('ForeignDictionary')}
                </span>
              </GovTag>
            )}
          </div>
          <span className="text-xs font-medium text-card-description dark:text-gray-300 leading-none">
            {t('Class')}
          </span>
        </div>
        <button
          onClick={(event) => {
            event.stopPropagation();
            data.onFocus?.();
            setOpenDetail(true);
          }}
        >
          <GovIcon name="three-dots-vertical" size="xs" color="primary" />
        </button>
      </div>

      {vlastnosti.length !== 0 && (
        <div className="flex flex-col gap-1.5 px-2.5 pb-2">
          {!propertiesCollapsed && (
            <div className="flex flex-col gap-1.5 pt-2">
              {vlastnosti.map((v, i) => (
                <div
                  key={`${getConceptId(v)}-${i}`}
                  className={clsx(
                    'flex items-center gap-0.5 relative pb-0.5 font-medium rounded-sm',
                    pendingConceptIds.has(getConceptId(v)) &&
                      'bg-status-warning-100 ring-1 ring-status-warning-200',
                  )}
                >
                  <span className="size-1.5 border-b border-l border-[#DDDDDD] rounded-bl-xs" />
                  <span
                    className={clsx(
                      'text-xs leading-none',
                      v.stale
                        ? 'text-status-error-700'
                        : 'text-card-description dark:text-gray-300',
                    )}
                  >
                    <PropertyLabel property={v} />
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            aria-expanded={!propertiesCollapsed}
            className="cursor-pointer text-xs font-medium flex items-center justify-between border-t border-gray-border/50 pt-2 text-dark-blue-subtle dark:text-gray-200"
            onClick={(event) => {
              event.stopPropagation();
              data.onPropertiesCollapsedChange?.(!propertiesCollapsed);
            }}
          >
            <span>
              {t('Properties')}{' '}
              <span className="px-1 py-0.5 rounded-xs bg-border-grey dark:bg-diagram-border">
                {vlastnosti.length}
              </span>
            </span>
            <GovIcon
              name="chevron-down"
              size="xs"
              className={clsx(
                '[&_svg]:transition-transform! [&_svg]:duration-300',
                !propertiesCollapsed && '[&_svg]:rotate-180!',
              )}
            />
          </button>
        </div>
      )}

      <Handle type="target" position={Position.Bottom} />
    </div>
  );
};

const ConceptNodeDetail = ({
  nodeId,
  data,
  open,
  onClose,
}: {
  nodeId: string;
  data: ConceptNodeData;
  open: boolean;
  onClose: () => void;
}) => {
  const dispatch = useDiagramDispatch();
  const canEditDiagram = useCanEditDiagram();
  const t = useTranslations('DictionaryDiagram.Node');
  const detailRef = useRef<HTMLDivElement>(null);
  const [showAllProperties, setShowAllProperties] = useState(false);
  const [showAllRelations, setShowAllRelations] = useState(false);
  const edges = useEdges<ConceptFlowEdge>();
  const nodes = useNodes<ConceptFlowNode>();
  const vztahy = useMemo(
    () =>
      edges.flatMap((edge) => {
        const isHierarchy = edge.data?.kind === 'hierarchie';
        const isOutgoing = edge.source === nodeId;
        const isIncoming = edge.target === nodeId;

        if (!isOutgoing && !isIncoming) return [];

        const relatedNodeId = isOutgoing ? edge.target : edge.source;
        const relatedNode = nodes.find((node) => node.id === relatedNodeId);
        const relatedConcept = relatedNode?.data;
        const label = isHierarchy
          ? isOutgoing
            ? t('ParentClass')
            : t('Subtype')
          : edge.data?.label;

        if (!label) return [];

        return [
          {
            id: edge.id,
            label,
            target: relatedConcept && getConceptLabel(relatedConcept.concept),
            direction: isOutgoing ? '→' : '←',
          },
        ];
      }),
    [edges, nodeId, nodes, t],
  );
  const visibleProperties = showAllProperties
    ? data.vlastnosti
    : data.vlastnosti.slice(0, 3);
  const visibleRelations = showAllRelations ? vztahy : vztahy.slice(0, 3);
  const hiddenPropertiesCount = data.vlastnosti.length - 3;
  const hiddenRelationsCount = vztahy.length - 3;
  const displayedOntologyName = data.readOnly
    ? (data.foreignOntologyName ?? t('ForeignDictionary'))
    : data.currentOntologyName;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (detailRef.current?.contains(event.target as Node)) return;

      onClose();
      data.onBlur?.();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [data, onClose, open]);

  return (
    <NodeToolbar
      nodeId={nodeId}
      isVisible={open}
      position={Position.Right}
      align="end"
      offset={8}
      className="z-50"
    >
      <div
        ref={detailRef}
        onClick={(event) => event.stopPropagation()}
        className="nodrag nopan w-75 bg-white dark:bg-diagram-surface dark:text-gray-100 p-3 shadow-subtle border rounded-md border-gray-border/50 dark:border-diagram-border divide-y divide-gray-border/50 dark:divide-diagram-border space-y-2"
      >
        <div className="flex items-start justify-between pb-2">
          <div>
            {data.concept.stale ? (
              <span className="font-medium text-sm text-status-error-700">
                {getConceptLabel(data.concept)}
                <StaleConceptLabel />
              </span>
            ) : (
              <Link
                href={`/concept/${data.concept.slug}`}
                className="flex gap-1.5 items-center font-medium text-blue-hover hover:underline cursor-pointer text-sm"
              >
                <span>{getConceptLabel(data.concept)}</span>
                <GovIcon name="box-arrow-up-right" size="xs" />
              </Link>
            )}
            <div className="mt-1 flex flex-wrap gap-1">
              <GovTag type="subtle" size="xs" color="primary">
                <span className="font-bold">
                  {data.concept.typ?.includes('Vlastnost')
                    ? t('Property')
                    : data.concept.typ?.includes('Vztah')
                      ? t('Relationship')
                      : t('Class')}
                </span>
              </GovTag>
              {displayedOntologyName && (
                <GovTag
                  type="subtle"
                  size="xs"
                  color={data.readOnly ? 'warning' : 'success'}
                >
                  <span className="font-bold">{displayedOntologyName}</span>
                </GovTag>
              )}
            </div>
          </div>

          <button onClick={() => onClose()} className="flex items-center">
            <GovIcon name="x-lg" />
          </button>
        </div>
        <div className="pb-2.5">
          <span className="font-medium text-xs">{t('Properties')}</span>
          <div className="pl-5 space-y-1.5 pt-1.5">
            {visibleProperties.map((v, i) => (
              <div
                key={`${getConceptId(v)}-${i}`}
                className="flex items-center justify-between gap-0.5 relative font-medium rounded-sm"
              >
                <span className="flex min-w-0 items-center gap-0.5">
                  <span className="size-1.5 shrink-0 border-b border-l border-[#DDDDDD] rounded-bl-xs" />
                  <span
                    className={clsx(
                      'truncate text-xs leading-none',
                      v.stale
                        ? 'text-status-error-700'
                        : 'text-card-description dark:text-gray-300',
                    )}
                  >
                    <PropertyLabel property={v} />
                  </span>
                </span>
                {canEditDiagram && (
                  <button
                    type="button"
                    aria-label={t('RemoveProperty', {
                      name: getConceptLabel(v) ?? '',
                    })}
                    className="flex shrink-0 items-center"
                    onClick={() =>
                      dispatch({
                        type: 'removeVlastnost',
                        targetNodeId: nodeId,
                        vlastnostId: getConceptId(v),
                      })
                    }
                  >
                    <GovIcon name="trash" color="error" size="xs" />
                  </button>
                )}
              </div>
            ))}
            {!showAllProperties && hiddenPropertiesCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllProperties(true)}
                className="rounded-full bg-page-background dark:bg-diagram-hover px-2 py-1 text-xs text-card-description dark:text-gray-300 hover:bg-border-grey"
              >
                {t('More', { count: hiddenPropertiesCount })}
              </button>
            )}
          </div>
        </div>
        <div className="pb-2.5">
          <span className="font-medium text-xs">{t('Relationships')}</span>
          <div className="space-y-1.5 pt-1.5 pl-2">
            {visibleRelations.map((vztah) => (
              <div
                key={vztah.id}
                className="flex items-center gap-2 relative font-medium"
              >
                <GovIcon
                  name="bezier"
                  size="s"
                  className="[&_svg]:text-[#67329E]!"
                />
                <span className="text-xs text-card-description dark:text-gray-300 leading-none">
                  {vztah.label}
                  {vztah.target && ` ${vztah.direction} ${vztah.target}`}
                </span>
              </div>
            ))}
            {!showAllRelations && hiddenRelationsCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllRelations(true)}
                className="rounded-full bg-page-background dark:bg-diagram-hover px-2 py-1 text-xs text-card-description dark:text-gray-300 hover:bg-border-grey"
              >
                {t('More', { count: hiddenRelationsCount })}
              </button>
            )}
          </div>
        </div>
        {canEditDiagram && (
          <div>
            <span className="font-medium text-xs">{t('Actions')}</span>
            <div className="flex flex-col gap-1">
              {!data.concept.stale && (
                <GovButton
                  color="primary"
                  type="outlined"
                  size="xs"
                  href={`${process.env.NEXT_PUBLIC_BASE_PATH}/concept/${data.concept.slug}/edit`}
                  iconStart={<GovIcon name="pencil" color="primary" />}
                >
                  {t('EditConcept')}
                </GovButton>
              )}
              <GovButton
                color="error"
                size="xs"
                type="outlined"
                onClick={() => {
                  data.onRemove?.();
                  dispatch({ type: 'removeNode', nodeId });
                }}
              >
                <GovIcon name="trash" /> {t('RemoveFromDiagram')}
              </GovButton>
            </div>
          </div>
        )}
      </div>
    </NodeToolbar>
  );
};
