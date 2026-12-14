/**
 * The articles as Markdown, for language models: llms-full.txt and each
 * article's `/<slug>.md`. Server only (route handlers, prerendered).
 */
import { articleMarkdown } from './feeds';
import type { Post } from './posts';

export async function renderArticle(post: Post): Promise<string> {
  return articleMarkdown(post, await post.entry.getText('processed'));
}

export function markdownResponse(text: string): Response {
  return new Response(text, {
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
}
