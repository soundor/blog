import { createFileRoute } from '@tanstack/react-router';

import { sitemap, type SitemapEntry } from '../lib/feeds';
import { editorial, usedCategories } from '../lib/library';
import { posts } from '../lib/posts';
import { launched } from '../site';

/**
 * The pages search engines may index: none before launch; after it, the home
 * page, every real article and the categories that have one. Prerendered.
 */
export function entries(): SitemapEntry[] {
  if (!launched) return [];
  const real = editorial(posts);
  return [
    { path: '/', lastModified: real[0]?.date },
    ...real.map((post) => ({
      path: post.url,
      lastModified: post.updated ?? post.date,
    })),
    ...usedCategories(real).map((id) => ({ path: `/category/${id}/` })),
  ];
}

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () =>
        new Response(sitemap(entries()), {
          headers: { 'content-type': 'application/xml; charset=utf-8' },
        }),
    },
  },
});
