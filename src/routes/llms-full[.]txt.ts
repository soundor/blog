import { createFileRoute } from '@tanstack/react-router';

import { editorial } from '../lib/library';
import { renderArticle } from '../lib/llms';
import { posts } from '../lib/posts';

/** Every published article's Markdown, newest first. Prerendered. */
export const Route = createFileRoute('/llms-full.txt')({
  server: {
    handlers: {
      GET: async () =>
        new Response(
          (await Promise.all(editorial(posts).map(renderArticle))).join('\n\n'),
          { headers: { 'content-type': 'text/plain; charset=utf-8' } },
        ),
    },
  },
});
