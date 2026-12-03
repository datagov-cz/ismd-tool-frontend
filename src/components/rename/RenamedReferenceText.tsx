'use client';

import { useTranslations } from 'next-intl';

import type { RenamedReferenceDto } from '@/api/generated';

const RDFS = 'http://www.w3.org/2000/01/rdf-schema#';
const FIELDS: Record<
  string,
  'Range' | 'Domain' | 'SubClassOf' | 'SubPropertyOf'
> = {
  [`${RDFS}range`]: 'Range',
  [`${RDFS}domain`]: 'Domain',
  [`${RDFS}subClassOf`]: 'SubClassOf',
  [`${RDFS}subPropertyOf`]: 'SubPropertyOf',
};

const localName = (iri: string) =>
  iri.split(/[#/]/).filter(Boolean).pop() ?? iri;

/** The field of the referring concept that holds the reference, e.g. „Obor hodnot“. */
export const useRenamedReferenceField = () => {
  const t = useTranslations('RenameNotification.Reference.Fields');
  return (property: string) => {
    const field = FIELDS[property];
    return field ? t(field) : t('Other', { property: localName(property) });
  };
};

/** The agreed text for one reference left on a renamed IRI. Information only. */
export const RenamedReferenceText = ({
  reference,
}: {
  reference: RenamedReferenceDto;
}) => {
  const t = useTranslations('RenameNotification.Reference');
  const date = new Date(reference.renamedAt).toLocaleDateString('cs');
  const oldName = reference.oldName ?? reference.oldIri;
  const newName = reference.currentName ?? reference.currentIri;
  const iri = (chunks: React.ReactNode) => (
    <span className="break-all font-mono text-sm">{chunks}</span>
  );

  if (reference.status === 'RENAMED_THEN_DELETED') {
    return t.rich('RenamedThenDeleted', {
      oldName,
      newName,
      date,
      oldIri: reference.oldIri,
      iri,
    });
  }
  if (reference.entityType === 'VOCABULARY') {
    return t.rich('VocabularyItself', {
      oldName,
      newName,
      date,
      oldIri: reference.oldIri,
      iri,
    });
  }
  if (reference.cause === 'VOCABULARY_RENAME') {
    return t.rich('VocabularyRenamed', {
      oldVocabularyName: reference.oldVocabularyName ?? '',
      newVocabularyName:
        reference.newVocabularyName ?? reference.vocabularyName ?? '',
      name: oldName,
      date,
      oldIri: reference.oldIri,
      iri,
    });
  }
  return t.rich('ConceptRenamed', {
    oldName,
    newName,
    vocabularyName: reference.vocabularyName ?? reference.vocabularyIri ?? '',
    date,
    oldIri: reference.oldIri,
    iri,
  });
};
