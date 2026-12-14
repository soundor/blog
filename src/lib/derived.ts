import { readingMinutes } from './reading-time.ts';

/**
 * What is derived from an article's text, by field: each function gets the
 * whole `index.mdx` and returns a JSON value. plugins/article-data.ts runs
 * them at build time and whenever an article changes under `vite dev`, and
 * the pages get the values (`virtual:article-data`), never the text. Add a
 * field here to have it on every post (src/lib/posts.ts).
 */
export const derived = {
  /** Minutes to read the article. */
  readingTime: readingMinutes,
} satisfies Record<string, (source: string) => unknown>;

export type Derived = {
  readonly [Field in keyof typeof derived]: ReturnType<(typeof derived)[Field]>;
};
