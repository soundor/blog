import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, it } from 'node:test';

import { derived } from '../src/lib/derived.ts';
import { collect, isArticle } from './article-data.ts';

let root: string;
afterEach(() => rmSync(root, { recursive: true, force: true }));

/** A directory of `files` (path → content). */
function tree(files: Record<string, string>): string {
  root = mkdtempSync(join(tmpdir(), 'blog-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, 'content', path)), { recursive: true });
    writeFileSync(join(root, 'content', path), content);
  }
  return join(root, 'content');
}

describe('article data', () => {
  it('derives each field from the text of every article, by slug', () => {
    const content = tree({
      'posts/one/index.mdx': `---\ntitle: One\n---\n${'word '.repeat(660)}`,
      'posts/two/index.mdx': 'word',
      'posts/two/notes.md': 'word '.repeat(5000),
      'posts/three/cover.webp': '',
      'drafts/four/index.mdx': 'word',
    });
    const length = { length: (source: string) => source.length };
    assert.deepEqual(collect(content, length, false), {
      one: { length: 3319 },
      two: { length: 4 },
    });
    assert.deepEqual(
      collect(content, { readingTime: derived.readingTime }, true),
      {
        one: { readingTime: 3 },
        two: { readingTime: 1 },
        four: { readingTime: 1 },
      },
    );
    assert.deepEqual(collect(join(content, 'none'), derived, true), {});
  });

  it('lists validated metadata for browser lookups and excludes drafts in production', () => {
    const source = `---
title: A test article
description: A description long enough to pass the article schema.
date: 2026-12-26
authors: [dmitrii-balakin]
category: dsp
---
Body text`;
    const content = tree({
      'posts/one/index.mdx': source,
      'drafts/two/index.mdx': source,
    });
    const data = collect(content, derived, true);
    assert.deepEqual(data.two?.metadata, {
      title: 'A test article',
      description: 'A description long enough to pass the article schema.',
      date: '2026-12-26',
      authors: ['dmitrii-balakin'],
      category: 'dsp',
      tags: [],
      featured: false,
      slug: 'two',
      draft: true,
    });
    assert.deepEqual(Object.keys(collect(content, derived, false)), ['one']);
  });

  it('follows only the index.mdx of articles and drafts', () => {
    const content = '/repo/content';
    assert.equal(isArticle(content, '/repo/content/posts/a/index.mdx'), true);
    assert.equal(isArticle(content, '/repo/content/drafts/a/index.mdx'), true);
    assert.equal(isArticle(content, '/repo/content/posts/a/cover.svg'), false);
    assert.equal(isArticle(content, '/repo/content/LICENSE.md'), false);
    assert.equal(isArticle(content, '/repo/src/lib/posts.ts'), false);
  });
});
