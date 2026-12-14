import { createFileRoute } from '@tanstack/react-router';

import { categories } from '../lib/categories';
import { llms } from '../lib/feeds';
import { editorial, usedCategories } from '../lib/library';
import { posts } from '../lib/posts';

/** llms.txt: the published articles by category, for language models. Prerendered. */
export const Route = createFileRoute('/llms.txt')({
  server: {
    handlers: {
      GET: () => {
        const real = editorial(posts);
        return new Response(
          llms(
            usedCategories(real).map((id) => ({
              title: categories[id].title,
              items: real.filter((post) => post.category === id),
            })),
          ),
          { headers: { 'content-type': 'text/plain; charset=utf-8' } },
        );
      },
    },
  },
});
