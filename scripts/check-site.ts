/**
 * Checks the built site (dist/client) before it is deployed; `pnpm build`
 * runs it, so a site that fails it is never uploaded. It checks what
 * prerendering alone does not:
 *
 * - every page was written whole, has one <h1>, a title, a description and
 *   a canonical URL, and every internal link and #anchor resolves;
 * - every published article was prerendered, is indexable and is in the
 *   sitemap, in llms.txt and llms-full.txt with its Markdown at
 *   <slug>.md, robots.txt names the sitemap, and no draft was prerendered;
 * - with REQUIRE_ANALYTICS=true (the deploy), every page carries Umami's
 *   tracker;
 * - every example in examples/ was built (pnpm build:examples) into
 *   examples/<name>/, a player the articles embed rather than a page: it is
 *   always `noindex` and skips the page checks above.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { glob } from 'node:fs/promises';
import { join } from 'node:path';

import { siteUrl } from '../src/site.ts';
import { listPosts, type PostFile } from './posts.ts';

export interface SiteOptions {
  readonly root: string;
  readonly posts: readonly PostFile[];
  readonly requireAnalytics: boolean;
  /** The examples' names: the folders in examples/. */
  readonly examples: readonly string[];
}

const noindex = /<meta name="robots" content="[^"]*noindex[^"]*"\/?>/;
const tracker = /<script[^>]+src="https:\/\/cloud\.umami\.is\/script\.js"/;

/** The problems in the built site, sorted; none is []. */
export async function checkSite(options: SiteOptions): Promise<string[]> {
  const { root } = options;
  const problems = new Set<string>();
  const fileFor = (path: string): string | undefined => {
    const clean = decodeURIComponent(path).replace(/\/$/, '');
    return [join(root, clean, 'index.html'), join(root, clean)].find(
      (candidate) => existsSync(candidate) && candidate !== root,
    );
  };
  const ids = new Map<string, Set<string>>();
  const idsOf = (file: string): Set<string> => {
    let found = ids.get(file);
    if (!found) {
      const html = readFileSync(file, 'utf8');
      found = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!));
      ids.set(file, found);
    }
    return found;
  };

  const pages: string[] = [];
  for await (const page of glob('**/*.html', {
    cwd: root,
    exclude: ['examples/**'],
  })) {
    pages.push(page);
  }
  if (!pages.includes('404.html')) problems.add('404.html: missing');

  for (const page of pages) {
    const html = readFileSync(join(root, page), 'utf8');
    if (!html.trimEnd().endsWith('</html>')) {
      problems.add(`${page}: incomplete (no </html>)`);
    }
    if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) {
      problems.add(`${page}: not exactly one <h1>`);
    }
    for (const [name, pattern] of [
      ['title', /<title>[^<]+<\/title>/],
      ['description', /<meta name="description" content="[^"]+"/],
      ['canonical URL', /<link rel="canonical" href="https:\/\/[^"]+"/],
    ] as const) {
      if (!pattern.test(html)) problems.add(`${page}: no ${name}`);
    }
    if (options.requireAnalytics && !tracker.test(html)) {
      problems.add(`${page}: no analytics tracker`);
    }
    for (const [, href] of html.matchAll(/\shref="([^"]+)"/g)) {
      if (!href || !/^[/#]/.test(href) || href.startsWith('//')) continue;
      const [path = '', anchor] = href.split('#');
      const target = path === '' ? join(root, page) : fileFor(path);
      if (target === undefined) {
        problems.add(`${page}: ${href}: no such page`);
      } else if (
        anchor &&
        target.endsWith('.html') &&
        !idsOf(target).has(decodeURIComponent(anchor))
      ) {
        problems.add(`${page}: ${href}: no such anchor`);
      }
    }
  }

  const read = (file: string) =>
    existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : '';
  const sitemap = read('sitemap.xml');
  const feed = read('rss.xml');
  const robots = read('robots.txt');
  const llms = read('llms.txt');
  const llmsFull = read('llms-full.txt');
  if (!sitemap.includes('<urlset')) problems.add('sitemap.xml: missing');
  for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = URL.parse(loc!);
    const file = url && `${url.pathname.slice(1)}index.html`;
    if (
      !url ||
      url.origin !== siteUrl ||
      !url.pathname.endsWith('/') ||
      url.search ||
      url.hash ||
      !file ||
      !pages.includes(file)
    ) {
      problems.add(`sitemap.xml: ${loc}: not a direct page URL`);
      continue;
    }
    const html = readFileSync(join(root, file), 'utf8');
    const canonicals = [
      ...html.matchAll(/<link rel="canonical" href="([^"]+)"/g),
    ];
    if (canonicals.length !== 1 || canonicals[0]?.[1] !== loc) {
      problems.add(`sitemap.xml: ${loc}: does not match the page canonical`);
    }
  }
  if (!feed.includes('<rss')) problems.add('rss.xml: missing');
  if (!robots.includes('User-agent')) problems.add('robots.txt: missing');
  if (!llms.startsWith('# ')) problems.add('llms.txt: missing');
  if (!robots.includes('Sitemap:')) {
    problems.add('robots.txt: names no sitemap');
  }

  for (const post of options.posts) {
    const page = `${post.slug}/index.html`;
    const exists = existsSync(join(root, page));
    const markdown = `${post.slug}.md`;
    if (post.draft) {
      if (exists) problems.add(`${page}: a draft was published`);
      if (existsSync(join(root, markdown))) {
        problems.add(`${markdown}: a draft was published`);
      }
      continue;
    }
    if (!exists) {
      problems.add(`${page}: the article was not prerendered`);
      continue;
    }
    if (noindex.test(readFileSync(join(root, page), 'utf8'))) {
      problems.add(`${page}: the article is noindex`);
    }
    if (!sitemap.includes(`/${post.slug}/<`)) {
      problems.add(`sitemap.xml: does not list ${post.slug}`);
    }
    if (!llms.includes(`/${markdown})`)) {
      problems.add(`llms.txt: does not list ${post.slug}`);
    }
    if (!llmsFull.includes(`/${post.slug}/)\n`)) {
      problems.add(`llms-full.txt: does not include ${post.slug}`);
    }
    if (!existsSync(join(root, markdown))) {
      problems.add(`${markdown}: missing`);
    }
  }
  for (const example of options.examples) {
    const host = `examples/${example}/index.html`;
    if (!existsSync(join(root, host))) {
      problems.add(`${host}: missing (run pnpm build:examples)`);
    } else if (!noindex.test(readFileSync(join(root, host), 'utf8'))) {
      problems.add(`${host}: indexable`);
    }
  }
  return [...problems].sort();
}

if (import.meta.main) {
  const problems = await checkSite({
    root: new URL('../dist/client/', import.meta.url).pathname,
    posts: listPosts(),
    requireAnalytics: process.env.REQUIRE_ANALYTICS === 'true',
    examples: readdirSync(new URL('../examples/', import.meta.url), {
      withFileTypes: true,
    })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name),
  });
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    console.error(`\n${problems.length} problem(s) in the built site`);
    process.exit(1);
  }
  console.log(
    'The built site is complete: links and anchors resolve, and every article is indexable and in the sitemap.',
  );
}
