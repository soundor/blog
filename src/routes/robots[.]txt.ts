import { createFileRoute } from '@tanstack/react-router';

import { robots } from '../lib/feeds';

/** robots.txt, which names the sitemap. Prerendered. */
export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: () =>
        new Response(robots(), {
          headers: { 'content-type': 'text/plain; charset=utf-8' },
        }),
    },
  },
});
