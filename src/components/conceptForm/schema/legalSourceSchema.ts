import { z } from 'zod';

const CANONICAL_ELI_PREFIX = 'https://opendata.eselpoint.gov.cz/esel-esb/eli/';
const CANONICAL_DOMAIN = 'https://opendata.eselpoint.gov.cz/esel-esb';
const ELI_CZ = '/eli/cz/';
const RELATIVE_ELI_CZ = 'eli/cz/';
const FORBIDDEN_IRI_CHARS = new Set([
  '<',
  '>',
  '"',
  '{',
  '}',
  '|',
  '^',
  '`',
  '\\',
]);

// Same rule as the backend and the spreadsheet conversion: whatever precedes the first /eli/cz/ is
// replaced by the canonical e-Sbírka domain, so any host, or none, is accepted for an ELI reference.
const canonicalizeLegalSourceHost = (iri: string): string => {
  if (iri.startsWith(RELATIVE_ELI_CZ)) return `${CANONICAL_DOMAIN}/${iri}`;
  const eliIndex = iri.indexOf(ELI_CZ);
  return eliIndex < 0 ? iri : CANONICAL_DOMAIN + iri.slice(eliIndex);
};

const isValidLegalSourceIri = (value: string): boolean => {
  const iri = canonicalizeLegalSourceHost(value.trim());
  if (iri.includes(';')) return false;

  try {
    const protocol = new URL(iri).protocol;
    if (protocol !== 'http:' && protocol !== 'https:') return false;
  } catch {
    return false;
  }

  for (const character of iri) {
    if (character.charCodeAt(0) <= 0x20 || FORBIDDEN_IRI_CHARS.has(character)) {
      return false;
    }
  }

  return iri.startsWith(CANONICAL_ELI_PREFIX);
};

const LegalSourceIriSchema = z
  .string()
  .refine((value) => value.trim() === '' || isValidLegalSourceIri(value), {
    message: 'zadejte iri v korektním formátu',
  });

export const LegalSourceListSchema = z.array(LegalSourceIriSchema).optional();
