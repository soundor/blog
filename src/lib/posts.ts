import articleData from 'virtual:article-data';

import type { Author } from './authors.ts';
import { authors } from './authors.ts';
import { collection } from './collection.ts';
import type { Derived } from './derived.ts';
import { newestFirst } from './library.ts';

/**
 * The images beside the articles, as URLs of the built files: a cover is
 * written `./cover.webp` relative to its article.
 */
const images = import.meta.glob<string>(
  '../../content/posts/*/*.{avif,jpg,jpeg,png,svg,webp}',
  { eager: true, query: '?url', import: 'default' },
);

/** The drafts' images, in `pnpm dev` only. */
const draftImages: Record<string, string> = import.meta.env.DEV
  ? import.meta.glob<string>(
      '../../content/drafts/*/*.{avif,jpg,jpeg,png,svg,webp}',
      { eager: true, query: '?url', import: 'default' },
    )
  : {};

function imageUrl(entry: Derived['metadata'], file: string): string {
  const folder = entry.draft ? 'drafts' : 'posts';
  const path = `../../content/${folder}/${entry.slug}/${file.slice(2)}`;
  const url = (entry.draft ? draftImages : images)[path];
  if (url === undefined) {
    throw new Error(`content/${folder}/${entry.slug}: no image ${file}`);
  }
  return url;
}

const drafts = import.meta.env.DEV
  ? (await import('./drafts.ts')).drafts
  : undefined;

// Fumadocs only lists entries on the server. Use the same validated metadata
// on both sides and look up each lazy MDX body by its collection path.
function toPost({ metadata: post, ...derived }: Derived) {
  const { slug } = post;
  const entry = (post.draft ? drafts : collection)?.get(`${slug}/index.mdx`);
  if (!entry) throw new Error(`${slug}: missing article body`);
  return {
    ...post,
    url: `/${slug}/`,
    authors: post.authors.map((id): Author & { id: string } => ({
      id,
      ...authors[id],
    })),
    cover: post.cover && {
      src: imageUrl(post, post.cover.src),
      alt: post.cover.alt,
    },
    image: post.image && imageUrl(post, post.image),
    ...derived,
    entry,
  };
}

export type Post = ReturnType<typeof toPost>;

/**
 * Every article this build publishes, newest first. `pnpm dev` includes
 * the drafts; a production build never has them.
 */
export const posts: Post[] = newestFirst(
  Object.values(articleData).map(toPost),
);

export function findPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}
