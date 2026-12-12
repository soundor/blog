/**
 * The blog's authors. An article names its authors by these IDs
 * (`authors: [placeholder]`), which the content schema checks.
 *
 * Only real people (or the organization) belong here, added with their
 * consent. `placeholder` exists for the Lorem ipsum fixtures and goes with
 * them.
 */
export interface Author {
  readonly name: string;
  /** One line about the author, shown in an article's byline. */
  readonly title?: string;
  /** The author's own page (a profile, a website), for the byline and structured data. */
  readonly url?: string;
}

export const authors = {
  placeholder: {
    name: 'Placeholder Author',
    title: 'Lorem ipsum fixture',
  },
} as const satisfies Record<string, Author>;

export type AuthorId = keyof typeof authors;

export const authorIds = Object.keys(authors) as [AuthorId, ...AuthorId[]];
