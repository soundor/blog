/**
 * The site's identity and launch state: the one place the rest of the site
 * (metadata, sitemap, feed, robots.txt, analytics) and the build's checks
 * (scripts/check-site.ts) read them from. Plain TypeScript, so Node runs it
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

/**
 * Whether search engines may index the site, and analytics may count it.
 *
 * `false` (pre-launch): every page has `<meta name="robots" content="noindex">`,
 * the sitemap lists nothing and robots.txt names no sitemap, and the pages
 * carry no analytics tracker. Turning it on is a deliberate change, described
 * in AGENTS.md ("Launching"); the build refuses it while placeholder articles
 * remain.
 */
export const launched = false;

/** An absolute URL on the site, for a path such as `/some-article/`. */
export function absolute(path: string): string {
  return new URL(path, siteUrl).href;
}
