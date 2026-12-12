import { createFileRoute } from '@tanstack/react-router';

import { robots } from '../lib/feeds';
import { launched } from '../site';

/** robots.txt, which names the sitemap once the site has launched. Prerendered. */
export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: () =>
        new Response(robots(launched), {
          headers: { 'content-type': 'text/plain; charset=utf-8' },
        }),
    },
  },
});
