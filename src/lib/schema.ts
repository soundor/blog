import { z } from 'zod';

import { authorIds } from './authors.ts';
import { categoryIds } from './categories.ts';
import { slugPattern, tagSlug } from './slug.ts';

export { tagSlug };

/**
 * First URL segments the site uses itself: an article (served at
 * `/<slug>/`) cannot take them.
 */
export const reservedSlugs: ReadonlySet<string> = new Set([
  '404',
  'assets',
  'category',
  'tag',
  'posts',
  'rss.xml',
  'sitemap.xml',
  'robots.txt',
]);

/** A date written as `YYYY-MM-DD` (YAML reads it as a Date), kept as that string. */
const day = z
  .union([z.iso.date(), z.date()])
  .transform((value) =>
    typeof value === 'string' ? value : value.toISOString().slice(0, 10),
  );

/** A file next to the article, such as `./cover.webp`. */
const localFile = z
  .string()
  .regex(
    /^\.\/[\w.-]+\.(?:avif|jpe?g|png|svg|webp)$/,
    'must be an image next to the article, such as ./cover.webp',
  );

/** A raster image, which social networks show (they do not show SVG). */
const rasterFile = localFile.regex(
  /\.(?:avif|jpe?g|png|webp)$/,
  'must be a PNG, JPEG, WebP or AVIF image',
);

/** The frontmatter an article is written with. */
export const frontmatterSchema = z.strictObject({
  title: z.string().trim().min(1).max(120),
  /** One or two sentences: the article's summary in listings, search results and social cards. */
  description: z.string().trim().min(50).max(220),
  /** Publication date. */
  date: day,
  /** The date of the last substantial change, when there was one. */
  updated: day.optional(),
  authors: z.array(z.enum(authorIds)).min(1),
  category: z.enum(categoryIds),
  tags: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
  cover: z
    .strictObject({
      src: localFile,
      /** What the image shows, for people who cannot see it. */
      alt: z.string().trim().min(1),
    })
    .optional(),
  /** The image social networks show for the article (1200×630); defaults to the cover when it is raster. */
  image: rasterFile.optional(),
  /** Shown first on the home page: the newest featured article. */
  featured: z.boolean().default(false),
  /**
   * Lorem ipsum fixture content: always `noindex`, never in the sitemap, the
   * feed or structured data, and the site cannot launch while one exists.
   */
  placeholder: z.boolean().default(false),
});

export type Frontmatter = z.output<typeof frontmatterSchema>;

/**
 * The slug of the article at `path` (from the project root, like
 * `content/posts/<slug>/index.mdx`, absolute, or relative to
 * `content/posts`), or an error.
 */
export function slugOf(path: string): string {
  const relative = path
    .replaceAll('\\', '/')
    .replace(/^(?:.*\/)?content\/(?:posts|drafts)\//, '');
  const match = /^([^/]+)\/index\.mdx$/.exec(relative);
  if (!match?.[1]) {
    throw new Error(
      `${path}: an article is content/posts/<slug>/index.mdx (a draft content/drafts/<slug>/index.mdx), its folder naming its URL.`,
    );
  }
  const slug = match[1];
  if (!slugPattern.test(slug)) {
    throw new Error(
      `${path}: the folder name "${slug}" is the article's URL: use lowercase words joined by hyphens.`,
    );
  }
  if (reservedSlugs.has(slug)) {
    throw new Error(`${path}: "${slug}" is a URL the site uses itself.`);
  }
  return slug;
}

/**
 * The schema Fumadocs MDX checks each article against, at build time and in
 * `pnpm dev`. It adds what is derived from the file rather than written in
 * it: the slug, from the folder; and whether it is a draft, from the folder
 * it is in. Fumadocs MDX gives it only the file's path, from the project
 * root; the reading time is counted from the text by
 * plugins/reading-time.ts.
 */
export function postSchema({ path }: { path: string }) {
  return frontmatterSchema
    .superRefine((data, context) => {
      if (data.updated && data.updated < data.date) {
        context.addIssue({
          code: 'custom',
          path: ['updated'],
          message: 'is before the publication date',
        });
      }
      const slugs = data.tags.map(tagSlug);
      if (slugs.some((slug) => !slug)) {
        context.addIssue({
          code: 'custom',
          path: ['tags'],
          message: 'a tag needs letters or digits',
        });
      }
      if (new Set(slugs).size !== slugs.length) {
        context.addIssue({
          code: 'custom',
          path: ['tags'],
          message: 'has the same tag twice',
        });
      }
    })
    .transform((data) => ({
      ...data,
      slug: slugOf(path),
      /** In content/drafts: served by `pnpm dev` only, never built. */
      draft: /(?:^|\/)content\/drafts\//.test(path.replaceAll('\\', '/')),
    }));
}

export type PostData = z.output<ReturnType<typeof postSchema>>;
