import {
  addEdge,
  type Connection,
  type Edge,
  type EdgeChangeset,
  type Node,
  type NodeChangeset,
  type XYPosition,
} from '@xyflow/react';

import {
  type DiagramDto,
  DiagramEdgeDataEdgeKind,
  type DiagramLayoutDto,
  type DiagramLayoutOverlay,
  type DiagramPropertyRow,
  type ResolveConceptsResponseResolved,
} from '@/api/generated';

import {
  type Concept,
  getConceptId,
  getConceptIri,
  getConceptKind,
  getConceptOntologyName,
  getDefinicniObor,
  getLabelFromConceptIri,
} from './concept';

/** A foreign property is a row in the layout only. Its domain belongs to another vocabulary. */
export type DiagramProperty = Concept & {
  referenceOnly?: boolean;
  unavailable?: boolean;
};

export type ConceptNodeData = {
  concept: Concept;
  vlastnosti: DiagramProperty[];
  /** IRIs of the properties removed from this class; their domain stays this class. */
  hiddenVlastnosti?: string[];
  readOnly?: boolean;
  foreignOntologyName?: string;
  currentOntologyName?: string;
  propertiesCollapsed?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  onRemove?: () => void;
  onPropertiesCollapsedChange?: (_collapsed: boolean) => void;
};

export type RelationshipKind = 'obecny' | 'hierarchie' | 'ekvivalence';

export type ConceptEdgeData = {
  kind?: RelationshipKind;
  label?: string;
  vztahIri?: string;
  bends?: XYPosition[];
  emphasis?: 'connected' | 'dimmed';
  pendingChange?: boolean;
  stale?: boolean;
  /** The relationship this hierarchy edge replaces; staged as a conversion until Převzít deletes it. */
  convertedFrom?: ConvertedRelationship;
};

export type ConvertedRelationship = {
  vztahIri: string;
  label?: string;
  /** The relationship's own domain and range node ids, restored when the edge reverts to it. */
  source: string;
  target: string;
};

export type ConceptFlowNode = Node<ConceptNodeData, 'concept'>;
export type ConceptFlowEdge = Edge<ConceptEdgeData>;

export const isConceptNode = (node: Node): node is ConceptFlowNode =>
  node.type === 'concept';

export type DiagramState = {
  nodes: ConceptFlowNode[];
  edges: ConceptFlowEdge[];
  removedOverlays: DiagramLayoutOverlay[];
};

type DiagramContent = Pick<DiagramState, 'nodes' | 'edges'>;

export const initialDiagramState: DiagramState = {
  nodes: [],
  edges: [],
  removedOverlays: [],
};

export type DiagramAction =
  | { type: 'nodesChange'; changes: NodeChangeset<ConceptFlowNode> }
  | { type: 'edgesChange'; changes: EdgeChangeset<ConceptFlowEdge> }
  | { type: 'removeNode'; nodeId: string }
  | {
      type: 'connect';
      connection: Connection;
      kind?: RelationshipKind;
      swap?: boolean;
    }
  | {
      type: 'reconnect';
      edgeId: string;
      connection: Connection;
    }
  | {
      type: 'setEdgeKind';
      edgeId: string;
      kind: RelationshipKind;
      swap?: boolean;
    }
  | { type: 'setEdgeVztah'; edgeId: string; vztah: Concept }
  | { type: 'setEdgeBends'; edgeId: string; bends?: XYPosition[] }
  | { type: 'clearDiagram' }
  | {
      type: 'layoutSaved';
      expected: DiagramContent;
      saved: DiagramContent;
    }
  | {
      type: 'init';
      concepts: Concept[];
      diagram?: DiagramDto;
      foreignConcepts?: ResolveConceptsResponseResolved;
    }
  | { type: 'applyLayout'; positions: Record<string, XYPosition> }
  | {
      type: 'placeTrida';
      concept: Concept;
      position: XYPosition;
      allConcepts: Concept[];
    }
  | {
      type: 'setForeignOntologyName';
      conceptId: string;
      ontologyName: string;
    }
  | {
      type: 'setPropertiesCollapsed';
      nodeId: string;
      collapsed: boolean;
    }
  | {
      type: 'assignVlastnost';
      targetNodeId: string;
      propertyIri: string;
      allConcepts: Concept[];
    }
  | {
      type: 'removeVlastnost';
      targetNodeId: string;
      vlastnostId: string;
    };

export const getNadrazenaTrida = (c: Concept): string[] => {
  const v = c['nadřazená-třída'];
  return Array.isArray(v) ? v : v ? [v] : [];
};

export const getOborHodnot = (c: Concept): string | undefined =>
  c['obor-hodnot'] ?? undefined;

export const getEkvivalentniPojem = (c: Concept): string[] =>
  c['ekvivalentní-pojem'] ?? [];

export const buildDefaultDiagram = (concepts: Concept[]): DiagramState => {
  const assigned = new Set<string>();
  const tridy = concepts.filter((c) => getConceptKind(c) === 'trida');

  const nodes: ConceptFlowNode[] = tridy.map((concept, i) => {
    const vlastnosti = concepts.filter(
      (c) =>
        getConceptKind(c) === 'vlastnost' &&
        getDefinicniObor(c) === getConceptIri(concept) &&
        !assigned.has(getConceptId(c)),
    );
    for (const v of vlastnosti) assigned.add(getConceptId(v));

    return {
      id: crypto.randomUUID(),
      type: 'concept' as const,
      position: { x: i, y: i },
      data: { concept, vlastnosti, propertiesCollapsed: true },
    };
  });

  const nodeIdByIri = new Map(
    nodes.map((n) => [getConceptIri(n.data.concept), n.id]),
  );

  const edges: ConceptFlowEdge[] = [];
  const seen = new Set<string>();

  const pushEdge = (
    sourceIri: string,
    targetIri: string,
    data: ConceptEdgeData,
  ) => {
    const source = nodeIdByIri.get(sourceIri);
    const target = nodeIdByIri.get(targetIri);
    if (!source || !target) return;
    const key =
      data.kind === 'obecny' && data.vztahIri
        ? `relationship:${data.vztahIri}`
        : `edge:${source}->${target}:${data.kind}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({
      id: crypto.randomUUID(),
      source,
      target,
      data,
    });
  };

  for (const trida of tridy) {
    for (const superIri of getNadrazenaTrida(trida)) {
      pushEdge(getConceptIri(trida) ?? '', superIri, { kind: 'hierarchie' });
    }
  }

  for (const vztah of concepts.filter((c) => getConceptKind(c) === 'vztah')) {
    const domain = getDefinicniObor(vztah);
    const range = getOborHodnot(vztah);
    if (!domain || !range) continue;
    pushEdge(domain, range, {
      kind: 'obecny',
      label: vztah.název?.cs,
      vztahIri: getConceptIri(vztah),
    });
  }

  return { nodes, edges, removedOverlays: [] };
};

const edgeKindFromDto = (
  edgeKind?: (typeof DiagramEdgeDataEdgeKind)[keyof typeof DiagramEdgeDataEdgeKind],
): RelationshipKind => {
  switch (edgeKind) {
    case DiagramEdgeDataEdgeKind.SUBCLASS_OF:
      return 'hierarchie';
    case DiagramEdgeDataEdgeKind.EXACT_MATCH:
      return 'ekvivalence';
    default:
      return 'obecny';
  }
};

const conceptIri = (nodeId: string): string =>
  nodeId.startsWith('iri:') ? nodeId.slice('iri:'.length) : nodeId;

const edgeKindToDto = (
  kind?: RelationshipKind,
): (typeof DiagramEdgeDataEdgeKind)[keyof typeof DiagramEdgeDataEdgeKind] => {
  switch (kind) {
    case 'hierarchie':
      return DiagramEdgeDataEdgeKind.SUBCLASS_OF;
    case 'ekvivalence':
      return DiagramEdgeDataEdgeKind.EXACT_MATCH;
    default:
      return DiagramEdgeDataEdgeKind.VZTAH;
  }
};

const diagramEdgeId = (
  kind: (typeof DiagramEdgeDataEdgeKind)[keyof typeof DiagramEdgeDataEdgeKind],
  source: string,
  target: string,
): string => {
  if (kind === DiagramEdgeDataEdgeKind.VZTAH) return conceptIri(source);
  return ['edge', kind, conceptIri(source), conceptIri(target)].join('|');
};

export const buildDiagramLayoutDto = (
  nodes: ConceptFlowNode[],
  edges: ConceptFlowEdge[],
  version: number,
  removedOverlays: DiagramLayoutOverlay[] = [],
): DiagramLayoutDto => {
  const persistedIdByNodeId = new Map(
    nodes.flatMap((node) => {
      const conceptId = getConceptId(node.data.concept);
      return [
        [node.id, conceptId],
        [node.id.replace(/^iri:/, ''), conceptId],
      ] as const;
    }),
  );

  const layoutEdges = edges.flatMap((edge) => {
    const source = persistedIdByNodeId.get(edge.source.replace('iri:', ''));
    const target = persistedIdByNodeId.get(edge.target.replace('iri:', ''));
    if (!source || !target) return [];

    const kind = edgeKindToDto(edge.data?.kind);
    const sourceNode = nodes.find((node) => node.id === edge.source);
    const targetNode = nodes.find((node) => node.id === edge.target);
    const exactMatchNeedsSwap =
      kind === DiagramEdgeDataEdgeKind.EXACT_MATCH &&
      sourceNode?.data.readOnly === true &&
      targetNode?.data.readOnly !== true;
    const relationshipNeedsSwap =
      kind === DiagramEdgeDataEdgeKind.VZTAH &&
      sourceNode?.data.readOnly === true &&
      targetNode?.data.readOnly !== true;
    const persistedSource =
      exactMatchNeedsSwap || relationshipNeedsSwap ? target : source;
    const persistedTarget =
      exactMatchNeedsSwap || relationshipNeedsSwap ? source : target;
    const persistedEdgeIri =
      kind === DiagramEdgeDataEdgeKind.VZTAH
        ? edge.data?.vztahIri
        : persistedSource;
    if (!persistedEdgeIri) return [];
    const id = diagramEdgeId(kind, persistedEdgeIri, persistedTarget);

    return [
      {
        id,
        source: persistedSource,
        target: persistedTarget,
        segments: edge.data?.bends ?? [],
      },
    ];
  });

  return {
    nodes: nodes.map((node) => ({
      id: persistedIdByNodeId.get(node.id) ?? node.id,
      position: node.position,
      parentId: node.parentId
        ? persistedIdByNodeId.get(node.parentId)
        : undefined,
      collapsed: node.data.propertiesCollapsed ?? true,
      visibleProperties: node.data.vlastnosti.map(getConceptId),
      hiddenProperties: node.data.hiddenVlastnosti ?? [],
    })),
    edges: layoutEdges,
    overlays: removedOverlays,
    version,
  };
};

// A pending edit belongs to this vocabulary even if the property has since been deleted.
const isReferenceRow = (row: DiagramPropertyRow, local: boolean) =>
  !!row.iri && !local && !row.hasPendingEdits && !row.pendingEdit;

export const getDiagramReferenceIris = (
  diagram: DiagramDto,
  concepts: Concept[],
) => {
  const localIris = new Set(concepts.map(getConceptIri));
  const iris = new Set<string>();
  for (const node of diagram.nodes ?? []) {
    if (node.data?.readOnly) {
      const iri = node.data.iri ?? node.id?.replace(/^iri:/, '');
      if (iri) iris.add(iri);
    }
    for (const row of node.data?.properties ?? []) {
      if (row.iri && isReferenceRow(row, localIris.has(row.iri))) {
        iris.add(row.iri);
      }
    }
  }
  return [...iris].sort();
};

export const buildPersistedDiagram = (
  concepts: Concept[],
  diagram: DiagramDto,
  foreignConcepts?: ResolveConceptsResponseResolved,
): DiagramState => {
  const conceptsById = new Map<string, Concept>();

  for (const concept of concepts) {
    const metadata = concept.metadata;
    const aliases = [
      getConceptId(concept),
      concept.iri,
      concept.identifikátor,
      concept.slug,
      metadata?.slug,
      metadata && 'conceptIri' in metadata ? metadata.conceptIri : undefined,
      metadata?.id?.toString(),
    ];

    for (const alias of aliases) {
      if (alias) conceptsById.set(alias, concept);
    }
  }
  const assignedProperties = new Set<string>();

  const withDiagramState = (
    concept: Concept,
    iri: string | undefined,
    stale: boolean | undefined,
  ): Concept => {
    const fallbackLabel = getLabelFromConceptIri(iri);
    if (!stale && concept.název?.cs) return concept;

    return {
      ...concept,
      stale,
      název:
        concept.název?.cs || !fallbackLabel
          ? concept.název
          : { ...concept.název, cs: fallbackLabel },
    };
  };

  const nodes: ConceptFlowNode[] = (diagram.nodes ?? []).flatMap(
    (savedNode) => {
      if (!savedNode.id || !savedNode.position) return [];

      const nodeId = savedNode.id.replace(/^iri:/, '');
      const savedConceptIri = savedNode.data?.iri ?? nodeId;
      const resolvedConcept =
        conceptsById.get(nodeId) ??
        conceptsById.get(savedConceptIri) ??
        (savedNode.data?.slug
          ? conceptsById.get(savedNode.data.slug)
          : undefined) ??
        ({
          iri: savedConceptIri,
          slug: savedNode.data?.slug,
          název: savedNode.data?.label,
          metadata: {
            iri: savedConceptIri,
            slug: savedNode.data?.slug,
            label: savedNode.data?.label?.cs,
            conceptType: savedNode.data?.conceptType ?? 'TRIDA',
          },
        } as Concept);
      const concept = withDiagramState(
        resolvedConcept,
        savedConceptIri,
        savedNode.data?.stale,
      );
      if (getConceptKind(concept) !== 'trida') return [];

      const savedProperties = savedNode.data?.properties;
      const vlastnosti = savedProperties
        ? savedProperties.flatMap((savedProperty) => {
            const propertyIri = savedProperty.iri;
            const propertyId = propertyIri ?? savedProperty.slug;
            if (!propertyId || assignedProperties.has(propertyId)) return [];

            // A slug can occur in two vocabularies. Prefer the exact IRI whenever present.
            const localProperty = conceptsById.get(propertyId);
            const referenceOnly = isReferenceRow(
              savedProperty,
              !!localProperty,
            );
            // The diagram endpoint marks rows outside the local graph as stale.
            // Only a successful reference lookup can restore their live label.
            const reference = referenceOnly
              ? foreignConcepts?.[propertyId]
              : undefined;
            const unavailable =
              referenceOnly && (!foreignConcepts || savedProperty.unavailable);
            const names = reference?.conceptName ?? savedProperty.label;
            const label = names?.cs ?? (names && Object.values(names)[0]);
            const slug = reference?.conceptSlug ?? savedProperty.slug;
            const resolvedProperty =
              localProperty ??
              ({
                iri: propertyIri,
                slug,
                název: label ? { cs: label } : names,
                metadata: {
                  iri: propertyIri,
                  slug,
                  label,
                  ontologyLabel: reference?.ontologyName,
                  conceptType: 'VLASTNOST',
                },
              } as Concept);
            const property = withDiagramState(
              resolvedProperty,
              propertyIri,
              reference || unavailable ? false : savedProperty.stale,
            );

            assignedProperties.add(getConceptId(property));
            return [
              referenceOnly
                ? { ...property, referenceOnly, unavailable }
                : property,
            ];
          })
        : concepts.filter(
            (candidate) =>
              getConceptKind(candidate) === 'vlastnost' &&
              getDefinicniObor(candidate) === getConceptIri(concept) &&
              !assignedProperties.has(getConceptId(candidate)),
          );
      vlastnosti.forEach((property) =>
        assignedProperties.add(getConceptId(property)),
      );
      const names = foreignConcepts?.[savedConceptIri]?.ontologyName;
      return [
        {
          id: nodeId,
          type: 'concept' as const,
          position: savedNode.position,
          parentId: savedNode.parentId,
          data: {
            concept,
            vlastnosti,
            hiddenVlastnosti: savedNode.hiddenProperties ?? [],
            readOnly: savedNode.data?.readOnly,
            propertiesCollapsed: savedNode.collapsed ?? true,
            foreignOntologyName:
              names?.cs ?? (names && Object.values(names)[0]),
          },
        },
      ];
    },
  );

  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  const relationshipConcepts = concepts.filter(
    (concept) => getConceptKind(concept) === 'vztah',
  );

  /** The staged conversion a hierarchy edge stands for, so it can still be discarded or reverted. */
  const convertedFromFor = (
    sourceIri: string | undefined,
    targetIri: string | undefined,
    sourceId: string,
    targetId: string,
  ): ConvertedRelationship | undefined => {
    const entry = (diagram.pendingEdits ?? []).find(
      (item) =>
        item.pendingEdit?.convertToHierarchy?.addBroaderOn === sourceIri &&
        item.pendingEdit?.convertToHierarchy?.broader === targetIri,
    );
    if (!entry?.iri) return undefined;
    const vztah = conceptsById.get(entry.iri);
    return {
      vztahIri: entry.iri,
      label: entry.label?.cs ?? vztah?.název?.cs,
      source: (vztah && getDefinicniObor(vztah)) ?? sourceId,
      target: (vztah && getOborHodnot(vztah)) ?? targetId,
    };
  };

  const edges: ConceptFlowEdge[] = (diagram.edges ?? []).flatMap(
    (savedEdge) => {
      const { id, source, target } = savedEdge;
      if (!id || !source || !target) return [];

      const kind = edgeKindFromDto(savedEdge.data?.edgeKind);
      const savedSourceId = source.replace(/^iri:/, '');
      const savedTargetId = target.replace(/^iri:/, '');

      const sourceId = savedSourceId;
      const targetId = savedTargetId;
      const sourceNode = nodeById.get(sourceId);
      const targetNode = nodeById.get(targetId);
      if (!sourceNode || !targetNode) return [];

      const relationship =
        kind === 'obecny'
          ? ((savedEdge.data?.iri
              ? conceptsById.get(savedEdge.data.iri)
              : undefined) ??
            relationshipConcepts.find(
              (concept) =>
                getDefinicniObor(concept) ===
                  getConceptIri(sourceNode.data.concept) &&
                getOborHodnot(concept) ===
                  getConceptIri(targetNode.data.concept),
            ))
          : undefined;
      const relationshipIri =
        kind === 'obecny'
          ? (savedEdge.data?.iri ??
            (relationship ? getConceptIri(relationship) : undefined))
          : undefined;
      const relationshipLabel =
        kind === 'obecny'
          ? (savedEdge.data?.label?.cs ??
            relationship?.název?.cs ??
            getLabelFromConceptIri(relationshipIri))
          : undefined;
      const convertedFrom =
        kind === 'hierarchie'
          ? convertedFromFor(
              getConceptIri(sourceNode.data.concept),
              getConceptIri(targetNode.data.concept),
              sourceId,
              targetId,
            )
          : undefined;

      return [
        {
          id,
          source: sourceId,
          target: targetId,
          data: {
            kind,
            label: relationshipLabel,
            vztahIri: relationshipIri,
            convertedFrom,
            stale: savedEdge.data?.stale,
            bends: savedEdge.segments?.length
              ? savedEdge.segments.flatMap((segment) =>
                  segment.x === undefined || segment.y === undefined
                    ? []
                    : [{ x: segment.x, y: segment.y }],
                )
              : undefined,
          },
        },
      ];
    },
  );
  return { nodes, edges, removedOverlays: [] };
};

/**
 * The set a hierarchy or equivalence overlay must carry: the concept's current members with targets
 * added and removed. Always complete — materializing edits the concept as a full snapshot, so a set
 * built from the single edge being drawn would delete the concept's other members.
 *
 * <p>Removals are applied before additions, so one reconnect that moves an edge from one target to
 * another composes into a single correct set.
 *
 * <p>Returns undefined when the set is unchanged, which stages nothing rather than a no-op edit.
 */
const nextMemberSet = (
  current: string[],
  { add, remove }: { add?: string; remove?: string },
): string[] | undefined => {
  const pruned = remove
    ? current.filter((member) => member !== remove)
    : current;
  const next = add && !pruned.includes(add) ? [...pruned, add] : pruned;
  return next.length === current.length &&
    next.every((member, i) => member === current[i])
    ? undefined
    : next;
};

const nextBroaderConcept = (
  concept: Concept,
  change: { add?: string; remove?: string },
): string[] | undefined => nextMemberSet(getNadrazenaTrida(concept), change);

const nextExactMatch = (
  concept: Concept,
  change: { add?: string; remove?: string },
): string[] | undefined => nextMemberSet(getEkvivalentniPojem(concept), change);

/**
 * The conversion overlay for a hierarchy edge that replaces a relationship: one marker on the
 * relationship, which adds the parent and deletes the relationship together at Převzít.
 */
const getConvertOverlay = (
  edge: ConceptFlowEdge,
  nodes: ConceptFlowNode[],
): DiagramLayoutOverlay | undefined => {
  const from = edge.data?.convertedFrom;
  if (!from) return undefined;
  const sourceNode = nodes.find((node) => node.id === edge.source);
  const targetNode = nodes.find((node) => node.id === edge.target);
  const addBroaderOn = sourceNode && getConceptIri(sourceNode.data.concept);
  const broader = targetNode && getConceptIri(targetNode.data.concept);
  if (!addBroaderOn || !broader) return undefined;
  return {
    conceptIri: from.vztahIri,
    convertToHierarchy: { addBroaderOn, broader },
  };
};

const getRemovedEdgeOverlay = (
  edge: ConceptFlowEdge,
  nodes: ConceptFlowNode[],
): DiagramLayoutOverlay | undefined => {
  if (edge.data?.kind === 'obecny') {
    return edge.data.vztahIri ? { conceptIri: edge.data.vztahIri } : undefined;
  }
  // The parent is not in RDF yet, so discarding the conversion is the whole removal.
  if (edge.data?.convertedFrom) {
    return { conceptIri: edge.data.convertedFrom.vztahIri };
  }

  const sourceNode = nodes.find((node) => node.id === edge.source);
  const targetNode = nodes.find((node) => node.id === edge.target);
  const sourceIri = sourceNode && getConceptIri(sourceNode.data.concept);
  const targetIri = targetNode && getConceptIri(targetNode.data.concept);
  if (!sourceNode || !sourceIri) return undefined;

  if (edge.data?.kind === 'hierarchie') {
    if (!targetIri) return { conceptIri: sourceIri };
    const broaderConcept = nextBroaderConcept(sourceNode.data.concept, {
      remove: targetIri,
    });
    return broaderConcept
      ? { conceptIri: sourceIri, broaderConcept }
      : undefined;
  }

  if (!targetNode || !targetIri) return { conceptIri: sourceIri };

  // Mirrors getEdgeOverlay's subject choice, so removal targets the row the addition wrote.
  const swap = sourceNode.data.readOnly && !targetNode.data.readOnly;
  const subject = swap ? targetNode : sourceNode;
  const exactMatch = nextExactMatch(subject.data.concept, {
    remove: swap ? sourceIri : targetIri,
  });
  return exactMatch
    ? { conceptIri: swap ? targetIri : sourceIri, exactMatch }
    : undefined;
};

/**
 * Whether the relationship already asserts this domain/range pair. Such an overlay would stage a
 * write identical to what RDF holds, surfacing as a pending edit that changes nothing.
 */
const assertsRelationship = (
  vztah: Concept | undefined,
  domain: string,
  range: string,
): boolean =>
  !!vztah &&
  getDefinicniObor(vztah) === domain &&
  getOborHodnot(vztah) === range;

/**
 * The overlay for one drawn edge. {@code replacedMember} is the hierarchy parent or equivalent this
 * edge was just moved off, so a reconnect folds the removal and the addition into one complete set
 * rather than two overlays that overwrite each other.
 */
const getEdgeOverlay = (
  edge: ConceptFlowEdge,
  nodes: ConceptFlowNode[],
  vztah?: Concept,
  replacedMember?: string,
): DiagramLayoutOverlay | undefined => {
  const sourceNode = nodes.find((node) => node.id === edge.source);
  const targetNode = nodes.find((node) => node.id === edge.target);
  const sourceIri = sourceNode && getConceptIri(sourceNode.data.concept);
  const targetIri = targetNode && getConceptIri(targetNode.data.concept);
  if (!sourceIri || !targetIri) return undefined;

  switch (edge.data?.kind) {
    case 'hierarchie': {
      if (edge.data.convertedFrom) return getConvertOverlay(edge, nodes);
      // A foreign parent is never auto-drawn, so redrawing it by hand is the common way an
      // already-asserted hierarchy reaches this branch.
      const broaderConcept = nextBroaderConcept(sourceNode.data.concept, {
        add: targetIri,
        remove: replacedMember,
      });
      return broaderConcept
        ? { conceptIri: sourceIri, broaderConcept }
        : undefined;
    }
    case 'ekvivalence': {
      // The overlay subject must be own-graph, so a foreign source is written from the target side.
      const swap = sourceNode.data.readOnly && !targetNode.data.readOnly;
      const subject = swap ? targetNode : sourceNode;
      const exactMatch = nextExactMatch(subject.data.concept, {
        add: swap ? sourceIri : targetIri,
        remove: replacedMember,
      });
      return exactMatch
        ? { conceptIri: swap ? targetIri : sourceIri, exactMatch }
        : undefined;
    }
    case 'obecny': {
      if (!edge.data.vztahIri) return undefined;
      const swap = sourceNode.data.readOnly && !targetNode.data.readOnly;
      const domain = swap ? targetIri : sourceIri;
      const range = swap ? sourceIri : targetIri;
      // A foreign range is never auto-drawn, so redrawing it by hand is the common way an
      // already-asserted relationship reaches this branch.
      if (assertsRelationship(vztah, domain, range)) return undefined;
      return { conceptIri: edge.data.vztahIri, domain, range };
    }
    default:
      return undefined;
  }
};

const addRemovedOverlays = (
  current: DiagramLayoutOverlay[],
  additions: Array<DiagramLayoutOverlay | undefined>,
) => {
  const overlays = new Map(
    current.map((overlay) => [overlay.conceptIri, overlay]),
  );

  for (const addition of additions) {
    if (!addition) continue;
    const existing = overlays.get(addition.conceptIri);
    const clearsOverlay = Object.keys(addition).length === 1;

    overlays.set(
      addition.conceptIri,
      // A conversion deletes the relationship, so no repoint staged on it earlier survives.
      !existing || clearsOverlay || addition.convertToHierarchy
        ? addition
        : {
            ...existing,
            ...addition,
            // Any later edit to the relationship supersedes its conversion.
            convertToHierarchy: undefined,
            // Each overlay already carries the complete resulting set, so the latest one replaces
            // its predecessor; unioning would resurrect a removed member.
            broaderConcept:
              addition.broaderConcept !== undefined
                ? addition.broaderConcept
                : existing.broaderConcept,
            exactMatch:
              addition.exactMatch !== undefined
                ? addition.exactMatch
                : existing.exactMatch,
          },
    );
  }

  return Array.from(overlays.values());
};

export const diagramReducer = (
  state: DiagramState,
  action: DiagramAction,
): DiagramState => {
  switch (action.type) {
    case 'nodesChange':
      return { ...state, nodes: action.changes.applyTo(state.nodes) };

    case 'removeNode': {
      if (!state.nodes.some((node) => node.id === action.nodeId)) return state;

      return {
        ...state,
        nodes: state.nodes.filter((node) => node.id !== action.nodeId),
        edges: state.edges.filter(
          (edge) =>
            edge.source !== action.nodeId && edge.target !== action.nodeId,
        ),
      };
    }

    case 'edgesChange':
      return {
        ...state,
        edges: action.changes.applyTo(state.edges),
        removedOverlays: addRemovedOverlays(
          state.removedOverlays,
          action.changes.getByType('remove').flatMap((change) => {
            const edge = state.edges.find((item) => item.id === change.id);
            return edge ? [getRemovedEdgeOverlay(edge, state.nodes)] : [];
          }),
        ),
      };

    case 'connect': {
      const c = action.connection;
      const conn: Connection = action.swap
        ? {
            ...c,
            source: c.target,
            target: c.source,
          }
        : c;
      const edge: ConceptFlowEdge = {
        ...conn,
        id: crypto.randomUUID(),
        ...(action.kind ? { data: { kind: action.kind } } : {}),
      };
      return {
        ...state,
        edges: addEdge(edge, state.edges),
        removedOverlays: addRemovedOverlays(state.removedOverlays, [
          getEdgeOverlay(edge, state.nodes),
        ]),
      };
    }

    case 'reconnect': {
      const previousEdge = state.edges.find(
        (edge) => edge.id === action.edgeId,
      );
      if (
        !previousEdge ||
        (previousEdge.source === action.connection.source &&
          previousEdge.target === action.connection.target) ||
        state.edges.some(
          (edge) =>
            edge.id !== action.edgeId &&
            edge.source === action.connection.source &&
            edge.target === action.connection.target &&
            (edge.sourceHandle ?? null) === action.connection.sourceHandle &&
            (edge.targetHandle ?? null) === action.connection.targetHandle,
        )
      ) {
        return state;
      }

      const updatedEdge: ConceptFlowEdge = {
        ...previousEdge,
        ...action.connection,
        data: {
          ...previousEdge.data,
          bends: undefined,
        },
      };

      // A hierarchy or equivalence reconnect is one move, not a removal plus an addition: both
      // overlays would seed from the same unchanged set, so the second would overwrite the first.
      const previousTarget = state.nodes.find(
        (node) => node.id === previousEdge.target,
      );
      const setValued =
        previousEdge.data?.kind === 'hierarchie' ||
        previousEdge.data?.kind === 'ekvivalence';
      const replacedMember =
        setValued && previousTarget
          ? getConceptIri(previousTarget.data.concept)
          : undefined;

      return {
        ...state,
        edges: state.edges.map((edge) =>
          edge.id === action.edgeId ? updatedEdge : edge,
        ),
        removedOverlays: addRemovedOverlays(
          state.removedOverlays,
          replacedMember
            ? [
                getEdgeOverlay(
                  updatedEdge,
                  state.nodes,
                  undefined,
                  replacedMember,
                ),
              ]
            : [
                getRemovedEdgeOverlay(previousEdge, state.nodes),
                getEdgeOverlay(updatedEdge, state.nodes),
              ],
        ),
      };
    }

    case 'setEdgeKind': {
      const previousEdge = state.edges.find(
        (edge) => edge.id === action.edgeId,
      );
      if (!previousEdge) return state;
      const base = action.swap
        ? {
            ...previousEdge,
            source: previousEdge.target,
            target: previousEdge.source,
          }
        : previousEdge;
      const clearsRelationship = action.kind !== 'obecny';
      if (
        base.source === previousEdge.source &&
        base.target === previousEdge.target &&
        previousEdge.data?.kind === action.kind &&
        (!clearsRelationship ||
          (!previousEdge.data.label && !previousEdge.data.vztahIri))
      ) {
        return state;
      }
      // Relationship → hierarchy is one op (convertToHierarchy), not a removal plus an addition:
      // the removal half is a bare discard, which never deletes the relationship.
      const converting =
        action.kind === 'hierarchie' &&
        previousEdge.data?.kind === 'obecny' &&
        !!previousEdge.data.vztahIri;
      const convertedFrom = previousEdge.data?.convertedFrom;
      const reverting = !!convertedFrom && action.kind === 'obecny';

      const updatedEdge: ConceptFlowEdge = {
        ...base,
        data: converting
          ? {
              ...base.data,
              kind: action.kind,
              label: undefined,
              vztahIri: undefined,
              convertedFrom: {
                vztahIri: previousEdge.data!.vztahIri!,
                label: previousEdge.data!.label,
                source: previousEdge.source,
                target: previousEdge.target,
              },
            }
          : reverting
            ? {
                ...base.data,
                kind: action.kind,
                label: convertedFrom.label,
                vztahIri: convertedFrom.vztahIri,
                convertedFrom: undefined,
              }
            : action.kind === 'obecny'
              ? { ...base.data, kind: action.kind }
              : {
                  ...base.data,
                  kind: action.kind,
                  label: undefined,
                  vztahIri: undefined,
                  convertedFrom: undefined,
                },
      };

      const revertsToOriginal =
        reverting &&
        updatedEdge.source === convertedFrom.source &&
        updatedEdge.target === convertedFrom.target;
      const additions = converting
        ? [getConvertOverlay(updatedEdge, state.nodes)]
        : revertsToOriginal
          ? // Back where RDF has it, so the conversion is discarded and nothing is restaged.
            [{ conceptIri: convertedFrom.vztahIri }]
          : reverting
            ? [getEdgeOverlay(updatedEdge, state.nodes)]
            : [
                getRemovedEdgeOverlay(previousEdge, state.nodes),
                getEdgeOverlay(updatedEdge, state.nodes),
              ];
      return {
        ...state,
        edges: state.edges.map((edge) =>
          edge.id === action.edgeId ? updatedEdge : edge,
        ),
        removedOverlays: addRemovedOverlays(state.removedOverlays, additions),
      };
    }

    case 'setEdgeVztah': {
      const edge = state.edges.find((item) => item.id === action.edgeId);
      if (!edge || edge.data?.kind !== 'obecny') return state;
      const label = action.vztah.název?.cs;
      const vztahIri = getConceptIri(action.vztah);
      if (edge.data.label === label && edge.data.vztahIri === vztahIri) {
        return state;
      }
      const updatedEdge: ConceptFlowEdge = {
        ...edge,
        data: {
          ...edge.data,
          label,
          vztahIri,
        },
      };
      const overlay = getEdgeOverlay(updatedEdge, state.nodes, action.vztah);
      // The guard found the relationship already asserted, so anything staged for it earlier in
      // this session is a no-op too; a bare entry discards the row rather than leaving it staged.
      const additions =
        !overlay && vztahIri ? [{ conceptIri: vztahIri }] : [overlay];
      return {
        ...state,
        edges: state.edges.map((item) =>
          item.id === action.edgeId ? updatedEdge : item,
        ),
        removedOverlays: addRemovedOverlays(state.removedOverlays, additions),
      };
    }

    case 'setEdgeBends': {
      const edge = state.edges.find((item) => item.id === action.edgeId);
      const bends = action.bends?.length ? action.bends : undefined;
      if (
        !edge ||
        edge.data?.bends === bends ||
        (!edge.data?.bends && !bends)
      ) {
        return state;
      }
      return {
        ...state,
        edges: state.edges.map((e) =>
          e.id === action.edgeId
            ? {
                ...e,
                data: {
                  ...e.data,
                  bends,
                },
              }
            : e,
        ),
      };
    }

    case 'clearDiagram':
      return state.nodes.length === 0 && state.edges.length === 0
        ? state
        : { ...state, nodes: [], edges: [] };

    case 'layoutSaved':
      if (
        state.nodes !== action.expected.nodes ||
        state.edges !== action.expected.edges
      ) {
        return state;
      }
      return {
        ...state,
        ...action.saved,
        removedOverlays: [],
      };

    case 'init':
      return action.diagram
        ? buildPersistedDiagram(
            action.concepts,
            action.diagram,
            action.foreignConcepts,
          )
        : buildDefaultDiagram(action.concepts);

    case 'applyLayout':
      return {
        ...state,
        nodes: state.nodes.map((n) =>
          action.positions[n.id]
            ? { ...n, position: action.positions[n.id] }
            : n,
        ),
        edges: state.edges.map((e) =>
          e.data?.bends ? { ...e, data: { ...e.data, bends: undefined } } : e,
        ),
      };

    case 'placeTrida': {
      if (getConceptKind(action.concept) !== 'trida') return state;
      const tridaId = getConceptId(action.concept);
      if (state.nodes.some((n) => getConceptId(n.data.concept) === tridaId)) {
        return state;
      }

      const readOnly = !action.allConcepts.some(
        (concept) => getConceptId(concept) === tridaId,
      );

      const assigned = new Set(
        state.nodes.flatMap((n) => n.data.vlastnosti.map(getConceptId)),
      );

      const vlastnosti = readOnly
        ? []
        : action.allConcepts.filter(
            (c) =>
              getConceptKind(c) === 'vlastnost' &&
              getDefinicniObor(c) === getConceptIri(action.concept) &&
              !assigned.has(getConceptId(c)),
          );

      const node: ConceptFlowNode = {
        id: crypto.randomUUID(),
        type: 'concept',
        position: action.position,
        data: {
          concept: action.concept,
          vlastnosti,
          readOnly,
          propertiesCollapsed: true,
          foreignOntologyName: readOnly
            ? getConceptOntologyName(action.concept)
            : undefined,
        },
      };

      return { ...state, nodes: [...state.nodes, node] };
    }

    case 'setForeignOntologyName': {
      const node = state.nodes.find(
        (candidate) =>
          candidate.data.readOnly &&
          getConceptId(candidate.data.concept) === action.conceptId,
      );
      if (!node || node.data.foreignOntologyName === action.ontologyName) {
        return state;
      }

      return {
        ...state,
        nodes: state.nodes.map((candidate) =>
          candidate === node
            ? {
                ...candidate,
                data: {
                  ...candidate.data,
                  foreignOntologyName: action.ontologyName,
                },
              }
            : candidate,
        ),
      };
    }

    case 'setPropertiesCollapsed': {
      const node = state.nodes.find(
        (candidate) => candidate.id === action.nodeId,
      );
      if (!node || node.data.propertiesCollapsed === action.collapsed) {
        return state;
      }

      return {
        ...state,
        nodes: state.nodes.map((candidate) =>
          candidate === node
            ? {
                ...candidate,
                data: {
                  ...candidate.data,
                  propertiesCollapsed: action.collapsed,
                },
              }
            : candidate,
        ),
      };
    }

    case 'assignVlastnost': {
      const { propertyIri } = action;
      const property = action.allConcepts.find(
        (concept) =>
          getConceptIri(concept) === propertyIri &&
          getConceptKind(concept) === 'vlastnost',
      );
      if (!property) return state;

      const targetNode = state.nodes.find(
        (node) => node.id === action.targetNodeId,
      );
      if (
        !targetNode ||
        targetNode.data.readOnly ||
        targetNode.data.vlastnosti.some(
          (vlastnost) => getConceptId(vlastnost) === propertyIri,
        )
      ) {
        return state;
      }

      const nodes = state.nodes.map((node) => {
        if (node.id === action.targetNodeId) {
          return {
            ...node,
            data: {
              ...node.data,
              vlastnosti: [...node.data.vlastnosti, property],
              propertiesCollapsed: false,
              // Dropping a property on a class that hid it shows it there again.
              hiddenVlastnosti: (node.data.hiddenVlastnosti ?? []).filter(
                (iri) => iri !== propertyIri,
              ),
            },
          };
        }

        if (node.data.vlastnosti.some((v) => getConceptId(v) === propertyIri)) {
          return {
            ...node,
            data: {
              ...node.data,
              vlastnosti: node.data.vlastnosti.filter(
                (v) => getConceptId(v) !== propertyIri,
              ),
            },
          };
        }

        return node;
      });

      const domain = getConceptIri(targetNode.data.concept);
      // Back on its live domain there is nothing to stage, only an earlier move to discard.
      const backHome = domain === getDefinicniObor(property);
      return {
        ...state,
        nodes,
        removedOverlays: addRemovedOverlays(state.removedOverlays, [
          domain
            ? backHome
              ? { conceptIri: propertyIri }
              : { conceptIri: propertyIri, domain }
            : undefined,
        ]),
      };
    }

    case 'removeVlastnost': {
      const targetNode = state.nodes.find(
        (node) => node.id === action.targetNodeId,
      );
      const removedProperty = targetNode?.data.vlastnosti.find(
        (vlastnost) => getConceptId(vlastnost) === action.vlastnostId,
      );
      if (!targetNode || !removedProperty) {
        return state;
      }

      const removedPropertyIri = getConceptIri(removedProperty);
      const classIri = getConceptIri(targetNode.data.concept);
      // A live row is hidden on this class; a stale one simply leaves the last-rendered list.
      const hides =
        !removedProperty.referenceOnly &&
        !removedProperty.stale &&
        !!removedPropertyIri;
      const nodes = state.nodes.map((node) =>
        node.id === action.targetNodeId
          ? {
              ...node,
              data: {
                ...node.data,
                vlastnosti: node.data.vlastnosti.filter(
                  (vlastnost) => getConceptId(vlastnost) !== action.vlastnostId,
                ),
                hiddenVlastnosti:
                  hides && removedPropertyIri
                    ? [
                        ...(node.data.hiddenVlastnosti ?? []).filter(
                          (iri) => iri !== removedPropertyIri,
                        ),
                        removedPropertyIri,
                      ]
                    : node.data.hiddenVlastnosti,
              },
            }
          : node,
      );

      // A live row sits outside its live domain only because a domain move was staged onto this class;
      // removing it discards that move. A row on its live domain has nothing staged to discard.
      const discards =
        !removedProperty.referenceOnly &&
        !!removedPropertyIri &&
        (removedProperty.stale ||
          getDefinicniObor(removedProperty) !== classIri);

      return {
        ...state,
        nodes,
        removedOverlays: discards
          ? addRemovedOverlays(state.removedOverlays, [
              { conceptIri: removedPropertyIri },
            ])
          : state.removedOverlays,
      };
    }

    default:
      return state;
  }
};
