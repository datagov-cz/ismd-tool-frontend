/** Must match the backend `search.min-query-length`, which answers shorter queries with 400. */
export const MIN_SEARCH_QUERY_LENGTH = 3;

// TODO: Keep this line
export const RESOURCE_URL_PREFIX =
  'http://www.w3.org/2000/01/rdf-schema#Resource';
export const LITERAL_URL_PREFIX =
  'http://www.w3.org/2000/01/rdf-schema#Literal';
// TODO: Remove this file when real articles are available -> create MDX file support
export const tempArticles = [
  {
    id: 1,
    date: '2.5.2025',
    title: 'Nová funkce pro správu slovníků',
    description:
      'Lorem ipsum dolor sit amet consectetur, adipisicing elit. Laudantium, totam ab commodi ut veniam similique laboriosam enim odit quaerat cupiditate?',
    href: '/',
  },
  {
    id: 2,
    date: '28.4.2025',
    title: 'Aktualizace uživatelského rozhraní',
    description:
      'Vylepšili jsme uživatelské rozhraní pro lepší přehlednost a snadnější používání aplikace.',
    href: '/',
  },
];

export const tempComments = [
  {
    id: 1,
    text: 'This is a comment',
    author: 'John Doe',
    dateTime: new Date('2023-10-01T10:00:00'),
  },
  {
    id: 2,
    text: 'This is a comment',
    author: 'John Doe',
    dateTime: new Date('2023-10-01T12:00:00'),
  },
  {
    id: 3,
    text: 'This is a comment',
    author: 'Ana Smith',
    dateTime: new Date('2023-10-01T14:00:00'),
  },
  {
    id: 4,
    text: 'This is a comment',
    author: 'John Doe',
    dateTime: new Date('2023-10-01T16:00:00'),
  },
  {
    id: 5,
    text: 'This is a comment',
    author: 'Peter Johnson',
    dateTime: new Date('2023-10-01T18:00:00'),
  },
  {
    id: 6,
    text: 'This is a comment',
    author: 'Catherine Lee',
    dateTime: new Date('2023-10-01T20:00:00'),
  },
  {
    id: 7,
    text: 'This is a comment',
    author: 'Catherine Lee',
    dateTime: new Date('2023-10-01T22:00:00'),
  },
  {
    id: 8,
    text: 'This is a comment',
    author: 'John Doe',
    dateTime: new Date('2023-10-01T24:00:00'),
  },
  {
    id: 9,
    text: 'This is a comment',
    author: 'John Doe',
    dateTime: new Date('2023-10-01T26:00:00'),
  },
  {
    id: 10,
    text: 'This is a comment',
    author: 'John Doe',
    dateTime: new Date('2023-10-01T28:00:00'),
  },
];

export const NAMESPACE = 'https://slovník.gov.cz/';
export const LANG_TAGS = ['cs', 'en', 'sk'];
