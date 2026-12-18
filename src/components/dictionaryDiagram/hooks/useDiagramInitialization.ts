import { ActionDispatch, useState } from 'react';

import {
  ConceptDetailModel,
  DiagramDto,
  ResolveConceptsResponseResolved,
} from '@/api/generated';

import { HistoryAction } from './withHistory';

export function useDiagramInitialization(
  {
    concepts,
    diagram,
    isReady,
    sourceKey,
    foreignConcepts,
  }: {
    concepts: ConceptDetailModel[];
    diagram: DiagramDto | undefined;
    isReady: boolean;
    sourceKey: string;
    foreignConcepts?: ResolveConceptsResponseResolved;
  },
  dispatch: ActionDispatch<[action: HistoryAction]>,
): boolean {
  const [initializedSource, setInitializedSource] = useState<string>();

  // Runs during render, so the first committed canvas is already the initialized one.
  if (isReady && initializedSource !== sourceKey) {
    setInitializedSource(sourceKey);

    const hasStoredLayout =
      (diagram?.nodes?.length ?? 0) > 0 ||
      (diagram?.edges?.length ?? 0) > 0 ||
      (diagram?.version ?? 0) !== 0;

    dispatch({
      type: 'init',
      concepts,
      diagram: hasStoredLayout ? diagram : undefined,
      foreignConcepts,
    });
  }

  return initializedSource === sourceKey;
}
