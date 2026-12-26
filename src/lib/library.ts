/**
 * What the site derives from the articles' metadata: the order, featured
 * article, categories, tags, neighbours and related articles. Pure
 * functions, so they are tested without a build (library.test.ts).
 */
import { type CategoryId, categoryIds } from './categories.ts';
import { tagSlug } from './slug.ts';

/** The metadata these functions need from an article. */
export interface Listed {
  readonly slug: string;
  readonly date: string;
  readonly sequence?: number;
  readonly title: string;
  readonly category: CategoryId;
  readonly tags: readonly string[];
  readonly featured: boolean;
  readonly draft: boolean;
}

/** Newest first, with same-day releases ordered by sequence, then title. */
export function newestFirst<T extends Listed>(posts: readonly T[]): T[] {
  return posts.toSorted(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      (b.sequence ?? 1) - (a.sequence ?? 1) ||
      a.title.localeCompare(b.title),
  );
}

/** Articles that are published: no drafts. */
export function editorial<T extends Listed>(posts: readonly T[]): T[] {
  return posts.filter((post) => !post.draft);
}

/** The article the home page leads with: the newest featured one, else the newest. */
export function featuredPost<T extends Listed>(
  posts: readonly T[],
): T | undefined {
  return posts.find((post) => post.featured) ?? posts[0];
}

/** Categories that have articles, in the configured order. */
export function usedCategories(posts: readonly Listed[]): CategoryId[] {
  const used = new Set(posts.map((post) => post.category));
  return categoryIds.filter((id) => used.has(id));
}

export interface Tag {
  readonly slug: string;
  readonly name: string;
  readonly count: number;
}

/** Every tag, by its URL segment, with the name it was first written with. */
export function collectTags(posts: readonly Listed[]): Tag[] {
  const tags = new Map<string, { name: string; count: number }>();
  for (const post of posts) {
    for (const name of post.tags) {
      const slug = tagSlug(name);
      const tag = tags.get(slug);
      if (tag) tag.count++;
      else tags.set(slug, { name, count: 1 });
    }
  }
  return [...tags]
    .map(([slug, { name, count }]) => ({ slug, name, count }))
    .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** The articles on either side of `slug` in `posts` (newest first). */
export function neighbours<T extends Listed>(
  posts: readonly T[],
  slug: string,
): { newer?: T; older?: T } {
  const index = posts.findIndex((post) => post.slug === slug);
  if (index < 0) return {};
  return { newer: posts[index - 1], older: posts[index + 1] };
}

/**
 * Up to `limit` articles related to `post`: the same category counts two,
 * each shared tag one; ties go to the newer article. Unrelated articles are
 * left out.
 */
export function relatedPosts<T extends Listed>(
  posts: readonly T[],
  post: Listed,
  limit = 3,
): T[] {
  const tags = new Set(post.tags.map(tagSlug));
  return posts
    .filter((other) => other.slug !== post.slug)
    .map((other) => ({
      other,
      score:
        (other.category === post.category ? 2 : 0) +
        other.tags.filter((tag) => tags.has(tagSlug(tag))).length,
    }))
    .filter(({ score }) => score > 0)
    .toSorted(
      (a, b) => b.score - a.score || b.other.date.localeCompare(a.other.date),
    )
    .slice(0, limit)
    .map(({ other }) => other);
}
