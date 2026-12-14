/**
 * The site's machine-readable files: the RSS feed, the sitemap,
 * robots.txt and llms.txt. Pure functions of the articles, tested in
 * feeds.test.ts; the routes under src/routes serve them and the build
 * prerenders them.
 */
import {
  absolute,
  siteDescription,
  siteName,
  siteUrl,
  soundor,
} from '../site.ts';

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
 * robots.txt: crawling allowed everywhere, so search engines can read each
 * page's `noindex` (a robots.txt that blocked them would leave already-known
 * URLs in results without it), and the sitemap.
 */
export function robots(): string {
  return [
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${absolute('/sitemap.xml')}`,
    '',
  ].join('\n');
}

export interface LlmsSection {
  readonly title: string;
  readonly items: readonly Pick<FeedItem, 'url' | 'title' | 'description'>[];
}

/** An article's Markdown twin: `/<slug>/` → `/<slug>.md`. */
export function markdownPath(url: string): string {
  return `${url.replace(/\/$/, '')}.md`;
}

/** Text in a Markdown link's label, on one line. */
function label(text: string): string {
  return text.replaceAll(/\s+/g, ' ').replaceAll(/([\\[\]])/g, '\\$1');
}

/**
 * llms.txt (https://llmstxt.org): the site's name and summary, then its
 * articles as links to their Markdown, a section per category. Only real,
 * published articles.
 */
export function llms(sections: readonly LlmsSection[]): string {
  return [
    `# ${siteName}`,
    '',
    `> ${siteDescription}`,
    '',
    ...sections
      .filter((section) => section.items.length > 0)
      .flatMap((section) => [
        `## ${section.title}`,
        '',
        ...section.items.map(
          (item) =>
            `- [${label(item.title)}](${absolute(markdownPath(item.url))}): ${item.description.replaceAll(/\s+/g, ' ')}`,
        ),
        '',
      ]),
    '## Optional',
    '',
    `- [All articles](${absolute('/llms-full.txt')}): every article's Markdown in one file`,
    `- [RSS feed](${absolute('/rss.xml')}): every article, newest first`,
    `- [Soundor](${soundor}/): the Soundor project`,
    '',
  ].join('\n');
}

/**
 * An article as Markdown, for `/<slug>.md` and llms-full.txt: its title and
 * address, then its processed Markdown with the site's links made absolute.
 * Interactive components stay as their JSX elements.
 */
export function articleMarkdown(
  article: { readonly title: string; readonly url: string },
  markdown: string,
): string {
  const body = markdown.replaceAll(
    /\]\((<?)\/(?!\/)/g,
    (_, bracket: string) => `](${bracket}${siteUrl}/`,
  );
  return `# ${article.title} (${absolute(article.url)})\n\n${body.trim()}\n`;
}
