import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, it } from 'node:test';

import { websiteId } from '../plugins/analytics.ts';
import { checkSite, type SiteOptions } from './check-site.ts';
import { listPosts } from './posts.ts';
import { fileFor } from './serve.ts';

let root: string;
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** A directory of `files` (path → content). */
function tree(files: Record<string, string>): string {
  root = mkdtempSync(join(tmpdir(), 'blog-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const robotsMeta = '<meta name="robots" content="noindex"/>';
const tracker = '<script src="https://cloud.umami.is/script.js"></script>';

/** A complete page with `body`, and `head` added to its metadata. */
function page(body: string, head = robotsMeta, path = '/'): string {
  return `<html><head><title>T</title><meta name="description" content="D"/><link rel="canonical" href="https://blog.soundor.dev${path}"/>${head}</head><body><h1>T</h1>${body}</body></html>`;
}

const site = {
  'index.html': page('<a href="/a/#x">a</a><a href="#top" id="top">t</a>'),
  '404.html': page(''),
  'a/index.html': page('<h2 id="x">X</h2>', '', '/a/'),
  'sitemap.xml':
    '<urlset><url><loc>https://blog.soundor.dev/a/</loc></url></urlset>',
  'rss.xml': '<rss></rss>',
  'robots.txt': 'User-agent: *\nAllow: /\n\nSitemap: x\n',
  'llms.txt': '# S\n\n- [A](https://blog.soundor.dev/a.md): A\n',
  'llms-full.txt': '# A (https://blog.soundor.dev/a/)\n\nA\n',
  'a.md': '# A (https://blog.soundor.dev/a/)\n\nA\n',
  'examples/e/index.html': `<html><head>${robotsMeta}</head></html>`,
};

function options(overrides: Partial<SiteOptions> = {}): SiteOptions {
  return {
    root,
    posts: [{ slug: 'a', draft: false }],
    requireAnalytics: false,
    examples: ['e'],
    ...overrides,
  };
}

describe('checkSite', () => {
  it('accepts a complete site', async () => {
    tree(site);
    assert.deepEqual(await checkSite(options()), []);
  });

  it('reports broken links, missing pages and incomplete files', async () => {
    tree({
      ...site,
      'index.html': page('<a href="/nope/">n</a><a href="/a/#gone">g</a>'),
      'a/index.html': '<html><body><h1>A</h1>',
    });
    assert.deepEqual(
      await checkSite(options({ posts: [{ slug: 'b', draft: false }] })),
      [
        'a/index.html: incomplete (no </html>)',
        'a/index.html: no canonical URL',
        'a/index.html: no description',
        'a/index.html: no title',
        'b/index.html: the article was not prerendered',
        'index.html: /a/#gone: no such anchor',
        'index.html: /nope/: no such page',
        'sitemap.xml: https://blog.soundor.dev/a/: does not match the page canonical',
      ],
    );
  });

  it('rejects sitemap URLs that redirect or disagree with the canonical', async () => {
    tree({
      ...site,
      'a/index.html': page('<h2 id="x">X</h2>', ''),
      'sitemap.xml': site['sitemap.xml'].replace(
        '</urlset>',
        '<url><loc>https://blog.soundor.dev/a</loc></url></urlset>',
      ),
    });
    assert.deepEqual(await checkSite(options()), [
      'sitemap.xml: https://blog.soundor.dev/a/: does not match the page canonical',
      'sitemap.xml: https://blog.soundor.dev/a: not a direct page URL',
    ]);
  });

  it('keeps every article in search', async () => {
    tree({
      ...site,
      'a/index.html': page('<h2 id="x">X</h2>'),
      'sitemap.xml': '<urlset></urlset>',
      'robots.txt': 'User-agent: *\nAllow: /\n',
      'llms.txt': '# S\n',
      'llms-full.txt': '',
    });
    assert.deepEqual(await checkSite(options()), [
      'a/index.html: the article is noindex',
      'llms-full.txt: does not include a',
      'llms.txt: does not list a',
      'robots.txt: names no sitemap',
      'sitemap.xml: does not list a',
    ]);
  });

  it('requires the analytics tracker when asked', async () => {
    tree({ ...site, 'index.html': page('<a href="/a/#x">a</a>', tracker) });
    assert.deepEqual(await checkSite(options({ requireAnalytics: true })), [
      '404.html: no analytics tracker',
      'a/index.html: no analytics tracker',
    ]);
  });

  it('reports a published draft', async () => {
    tree(site);
    assert.deepEqual(
      await checkSite(options({ posts: [{ slug: 'a', draft: true }] })),
      ['a.md: a draft was published', 'a/index.html: a draft was published'],
    );
  });

  it('requires every example, built and noindex', async () => {
    tree({ ...site, 'examples/e/index.html': '<html></html>' });
    assert.deepEqual(await checkSite(options({ examples: ['e', 'f'] })), [
      'examples/e/index.html: indexable',
      'examples/f/index.html: missing (run pnpm build:examples)',
    ]);
  });
});

describe('listPosts', () => {
  it('lists articles and drafts', () => {
    tree({
      'drafts/one/index.mdx': '---\ntitle: One\n---\nText',
      'posts/two/index.mdx': '---\ntitle: Two\n---\nText',
      'posts/three/notes.md': '',
    });
    assert.deepEqual(listPosts(root), [
      { slug: 'one', draft: true },
      { slug: 'two', draft: false },
    ]);
  });
});

describe('the preview server', () => {
  it('serves files and folders, and nothing outside the site', () => {
    tree({ 'index.html': '', 'a/index.html': '', 'x.css': '' });
    assert.equal(fileFor(root, '/'), join(root, 'index.html'));
    assert.equal(fileFor(root, '/a'), join(root, 'a/index.html'));
    assert.equal(fileFor(root, '/x.css'), join(root, 'x.css'));
    assert.equal(fileFor(root, '/b/'), undefined);
    assert.equal(fileFor(root, '/../etc/passwd'), undefined);
  });
});

describe('websiteId', () => {
  const id = '3f1c2e4a-9b7d-4c6e-8a5f-1d2b3c4e5f60';
  it('is null without a value, and accepts a UUID', () => {
    root = mkdtempSync(join(tmpdir(), 'blog-'));
    assert.equal(websiteId(undefined), null);
    assert.equal(websiteId('  '), null);
    assert.equal(websiteId(` ${id}\n`), id);
  });
  it('refuses anything else', () => {
    root = mkdtempSync(join(tmpdir(), 'blog-'));
    assert.throws(() => websiteId('"><script>'), /expected a UUID/);
  });
});
