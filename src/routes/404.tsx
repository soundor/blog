import { createFileRoute } from '@tanstack/react-router';

import { NotFound } from '../components/not-found';
import { pageHead } from '../lib/seo';

/**
 * Prerendered to 404.html, which GitHub Pages serves for every address
 * without a file. A page that matches no route, or an article that does not
 * exist, shows the same NotFound.
 */
export const Route = createFileRoute('/404')({
  head: () =>
    pageHead({
      title: 'Page not found',
      description: 'There is no page at this address.',
      path: '/404/',
      noindex: true,
    }),
  component: NotFound,
});
