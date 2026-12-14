/**
 * The site's identity: the one place the rest of the site (metadata,
 * sitemap, feed, robots.txt, analytics) and the build's checks
 * (scripts/check-site.ts) read it from. Plain TypeScript, so Node runs it
 * too.
 */

/** The site's own address, for canonical URLs, Open Graph, the sitemap and the feed. */
export const siteUrl = 'https://blog.soundor.dev';
export const siteHostname = 'blog.soundor.dev';
export const siteName = 'Soundor Blog';
export const siteDescription =
  'Technical articles on audio plugin development, DSP, and modern audio engineering.';
export const repository = 'https://github.com/soundor/blog';
export const soundor = 'https://soundor.dev';
export const language = 'en';

/** An absolute URL on the site, for a path such as `/some-article/`. */
export function absolute(path: string): string {
  return new URL(path, siteUrl).href;
}
