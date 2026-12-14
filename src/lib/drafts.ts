import { defineCollections } from 'fumadocs-mdx/macro';

import { postSchema } from './schema.ts';

/**
 * Drafts: `content/drafts/<slug>/index.mdx`, checked against the same
 * schema. Only `pnpm dev` imports this module (src/lib/posts.ts), so a
 * production build never compiles a draft or ships any of it. Publishing a
 * draft is moving its folder to content/posts.
 */
export const drafts = defineCollections({
  type: 'doc',
  dir: 'content/drafts',
  files: ['*/index.mdx'],
  async: true,
  // Each article's Markdown, for llms-full.txt and /<slug>.md.
  postprocess: { includeProcessedMarkdown: true },
  schema: postSchema,
});
