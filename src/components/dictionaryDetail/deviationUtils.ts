import { PublishedConceptDeviationModel } from '@/api/generated';

export const changedDeviationFields = (
  deviation: PublishedConceptDeviationModel,
) =>
  Object.keys(deviation).filter(
    (key) =>
      key !== 'status' &&
      key !== 'errorMessage' &&
      key !== 'origin' &&
      key !== 'source' &&
      key !== 'obor-hodnot-resolved' &&
      key !== 'referencované-pojmy-resolved' &&
      key !== 'agenda-resolved' &&
      key !== 'ais-resolved',
  );
