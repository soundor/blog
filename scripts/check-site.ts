/**
 * Checks the built site (dist/client) before it is deployed; `pnpm build`
 * runs it, so a site that fails it is never uploaded. It checks what
 * prerendering alone does not:
 *
 * - every page was written whole, has one <h1>, a title, a description and
 *   a canonical URL, and every internal link and #anchor resolves;
 * - every published article was prerendered, and no draft was;
 * - before launch, every page is `noindex`, the sitemap is empty, robots.txt
 *   names no sitemap and no page carries the analytics tracker;
 * - placeholder articles are `noindex` and absent from the sitemap, the feed
 *   and structured data, and the site cannot launch while one exists;
 * - with REQUIRE_ANALYTICS=true (the deploy after launch), every page
 *   carries Umami's tracker;
 * - every example in examples/ was built (pnpm build:examples) into
 *   examples/<name>/, a player the articles embed rather than a page: it is
 *   always `noindex` and skips the page checks above.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { glob } from 'node:fs/promises';
import { join } from 'node:path';

import { launched } from '../src/site.ts';
import { listPosts, type PostFile } from './posts.ts';

export interface SiteOptions {
  readonly root: string;
  readonly posts: readonly PostFile[];
  readonly launched: boolean;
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
    if (!options.launched && !noindex.test(html)) {
      problems.add(`${page}: indexable before launch`);
    }
    if (!options.launched && tracker.test(html)) {
      problems.add(`${page}: has the analytics tracker before launch`);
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
  if (!sitemap.includes('<urlset')) problems.add('sitemap.xml: missing');
  if (!feed.includes('<rss')) problems.add('rss.xml: missing');
  if (!robots.includes('User-agent')) problems.add('robots.txt: missing');
  if (!options.launched) {
    if (sitemap.includes('<url>')) {
      problems.add('sitemap.xml: lists pages before launch');
    }
    if (robots.includes('Sitemap:')) {
      problems.add('robots.txt: names the sitemap before launch');
    }
  }

  for (const post of options.posts) {
    const page = `${post.slug}/index.html`;
    const exists = existsSync(join(root, page));
    if (post.draft) {
      if (exists) problems.add(`${page}: a draft was published`);
      continue;
    }
    if (!exists) {
      problems.add(`${page}: the article was not prerendered`);
      continue;
    }
    if (!post.placeholder) continue;
    if (options.launched) {
      problems.add(
        `content/posts/${post.slug}: a placeholder article, and the site has launched`,
      );
    }
    const html = readFileSync(join(root, page), 'utf8');
    if (!noindex.test(html)) problems.add(`${page}: placeholder is indexable`);
    if (html.includes('application/ld+json')) {
      problems.add(`${page}: placeholder has structured data`);
    }
    if (sitemap.includes(`/${post.slug}/<`)) {
      problems.add(`sitemap.xml: lists placeholder ${post.slug}`);
    }
    if (feed.includes(`/${post.slug}/<`)) {
      problems.add(`rss.xml: lists placeholder ${post.slug}`);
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
    launched,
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
    `The built site is complete: links and anchors resolve, and indexing matches the launch state (${launched ? 'launched' : 'pre-launch'}).`,
  );
}
