import articleData from 'virtual:article-data';

import type { Author } from './authors.ts';
import { authors } from './authors.ts';
import { collection } from './collection.ts';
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

function imageUrl(entry: Entry, file: string): string {
  const folder = entry.draft ? 'drafts' : 'posts';
  const path = `../../content/${folder}/${entry.slug}/${file.slice(2)}`;
  const url = (entry.draft ? draftImages : images)[path];
  if (url === undefined) {
    throw new Error(`content/${folder}/${entry.slug}: no image ${file}`);
  }
  return url;
}

type Entry = (typeof collection.entries)[number];

/** What is derived from the article's text (src/lib/derived.ts). */
function derivedOf(entry: Entry) {
  const data = articleData[entry.slug];
  if (data === undefined) {
    throw new Error(`${entry.slug}: no derived data (plugins/article-data.ts)`);
  }
  return data;
}

function toPost(entry: Entry) {
  const { slug } = entry;
  return {
    slug,
    url: `/${slug}/`,
    title: entry.title,
    description: entry.description,
    date: entry.date,
    updated: entry.updated,
    authors: entry.authors.map((id): Author & { id: string } => ({
      id,
      ...authors[id],
    })),
    category: entry.category,
    tags: entry.tags,
    cover: entry.cover && {
      src: imageUrl(entry, entry.cover.src),
      alt: entry.cover.alt,
    },
    image: entry.image && imageUrl(entry, entry.image),
    featured: entry.featured,
    draft: entry.draft,
    placeholder: entry.placeholder,
    ...derivedOf(entry),
    entry,
  };
}

export type Post = ReturnType<typeof toPost>;

/** Drafts, in `pnpm dev` only: the condition leaves them out of a build. */
const draftEntries: Entry[] = import.meta.env.DEV
  ? (await import('./drafts.ts')).drafts.entries
  : [];

/**
 * Every article this build publishes, newest first. `pnpm dev` includes
 * the drafts; a production build never has them.
 */
export const posts: Post[] = newestFirst(
  [...collection.entries, ...draftEntries].map(toPost),
);

export function findPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}
