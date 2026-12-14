/**
 * The blog's authors. An article names its authors by these IDs
 * (`authors: [dmitrii-balakin]`), which the content schema checks.
 *
 * Only real people belong here, added with their consent.
 */
export interface Author {
  readonly type?: 'Person' | 'Organization';
  readonly name: string;
  /** One line about the author, shown in an article's byline. */
  readonly title?: string;
  /** The author's own page (a profile, a website), for the byline and structured data. */
  readonly url?: string;
}

export const authors = {
  'dmitrii-balakin': { name: 'Dmitrii Balakin', type: 'Person' },
} as const satisfies Record<string, Author>;

export type AuthorId = keyof typeof authors;

export const authorIds = Object.keys(authors) as [AuthorId, ...AuthorId[]];
