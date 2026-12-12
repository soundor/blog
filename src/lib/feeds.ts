/**
 * The site's machine-readable files: the RSS feed, the sitemap and
 * robots.txt. Pure functions of the articles and the launch state, tested in
 * feeds.test.ts; the routes under src/routes serve them and the build
 * prerenders them.
 */
import { absolute, siteDescription, siteName, siteUrl } from '../site.ts';

function escape(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** A `YYYY-MM-DD` date as RSS writes dates, at midnight UTC. */
function rfc822(day: string): string {
  return new Date(`${day}T00:00:00Z`).toUTCString();
}

export interface FeedItem {
  readonly url: string;
  readonly title: string;
  readonly description: string;
  readonly date: string;
  readonly category: string;
  readonly authors: readonly string[];
}

/** RSS 2.0, newest first, of `items`: only real, published articles. */
export function rss(items: readonly FeedItem[]): string {
  const latest = items[0]?.date;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    '  <channel>',
    `    <title>${escape(siteName)}</title>`,
    `    <link>${siteUrl}/</link>`,
    `    <description>${escape(siteDescription)}</description>`,
    '    <language>en</language>',
    `    <atom:link href="${absolute('/rss.xml')}" rel="self" type="application/rss+xml"/>`,
    ...(latest ? [`    <lastBuildDate>${rfc822(latest)}</lastBuildDate>`] : []),
    ...items.flatMap((item) => [
      '    <item>',
      `      <title>${escape(item.title)}</title>`,
      `      <link>${absolute(item.url)}</link>`,
      `      <guid isPermaLink="true">${absolute(item.url)}</guid>`,
      `      <description>${escape(item.description)}</description>`,
      `      <pubDate>${rfc822(item.date)}</pubDate>`,
      `      <category>${escape(item.category)}</category>`,
      ...item.authors.map(
        (author) => `      <dc:creator>${escape(author)}</dc:creator>`,
      ),
      '    </item>',
    ]),
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

export interface SitemapEntry {
  readonly path: string;
  /** `YYYY-MM-DD` of the last change, when known. */
  readonly lastModified?: string;
}

/** The sitemap of `entries`: the pages search engines may index. */
export function sitemap(entries: readonly SitemapEntry[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (entry) =>
        `  <url><loc>${absolute(entry.path)}</loc>${
          entry.lastModified ? `<lastmod>${entry.lastModified}</lastmod>` : ''
        }</url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * robots.txt. Crawling stays allowed before launch, so search engines can
 * read each page's `noindex`; a robots.txt that blocked them would leave
 * already-known URLs in results without it. The sitemap is named after
 * launch.
 */
export function robots(launched: boolean): string {
  return [
    'User-agent: *',
    'Allow: /',
    ...(launched ? ['', `Sitemap: ${absolute('/sitemap.xml')}`] : []),
    '',
  ].join('\n');
}
