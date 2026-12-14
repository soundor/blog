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
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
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
    assert.deepEqual(collect(content, derived, true), {
      one: { readingTime: 3 },
      two: { readingTime: 1 },
      four: { readingTime: 1 },
    });
    assert.deepEqual(collect(join(content, 'none'), derived, true), {});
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
