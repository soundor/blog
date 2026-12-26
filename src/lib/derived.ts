import { frontmatter } from 'fumadocs-core/content/md/frontmatter';

import { readingMinutes } from './reading-time.ts';
import { postSchema } from './schema.ts';

/**
 * What is derived from an article's text, by field: each function gets the
 * file and its path and returns a JSON value. plugins/article-data.ts runs
 * them at build time and whenever an article changes under `vite dev`, and
 * the pages get the values (`virtual:article-data`), never the text. Add a
 * field here to have it on every post (src/lib/posts.ts).
 */
export const derived = {
  metadata: (source, path) =>
    postSchema({ path }).parse(frontmatter(source).data),
  /** Minutes to read the article. */
  readingTime: readingMinutes,
} satisfies Record<string, (source: string, path: string) => unknown>;

export type Derived = {
  readonly [Field in keyof typeof derived]: ReturnType<(typeof derived)[Field]>;
};
