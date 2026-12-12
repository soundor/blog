import { createFileRoute } from '@tanstack/react-router';

import { categories } from '../lib/categories';
import { rss } from '../lib/feeds';
import { editorial } from '../lib/library';
import { posts } from '../lib/posts';

/** The feed of real articles: never drafts or placeholders. Prerendered. */
export const Route = createFileRoute('/rss.xml')({
  server: {
    handlers: {
      GET: () =>
        new Response(
          rss(
            editorial(posts).map((post) => ({
              ...post,
              category: categories[post.category].title,
              authors: post.authors.map((author) => author.name),
            })),
          ),
          { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } },
        ),
    },
  },
});
