import { defineCollections } from 'fumadocs-mdx/macro';

import { postSchema } from './schema.ts';

/**
 * The published articles: `content/posts/<slug>/index.mdx`, with their
 * images beside them. Compiled by Fumadocs MDX's Vite plugin; each body is
 * its own chunk, loaded when its page is (`async`), while every article's
 * metadata is available up front for listings.
 */
export const collection = defineCollections({
  type: 'doc',
  dir: 'content/posts',
  files: ['*/index.mdx'],
  async: true,
  schema: postSchema,
});
