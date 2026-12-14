import { createFileRoute } from '@tanstack/react-router';

import { renderArticle, markdownResponse } from '../lib/llms';
import { findPost } from '../lib/posts';

/** An article's Markdown, linked from llms.txt. Prerendered for every article. */
export const Route = createFileRoute('/{$slug}.md')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const post = findPost(params.slug);
        return post && !post.draft
          ? markdownResponse(await renderArticle(post))
          : new Response(null, { status: 404 });
      },
    },
  },
});
