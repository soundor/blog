import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  collectTags,
  editorial,
  featuredPost,
  type Listed,
  neighbours,
  newestFirst,
  relatedPosts,
  usedCategories,
} from './library.ts';
import { countWords, readingMinutes } from './reading-time.ts';
import { frontmatterSchema, postSchema, slugOf, tagSlug } from './schema.ts';

const frontmatter = {
  title: 'Lorem ipsum',
  description:
    'A placeholder description long enough to pass the schema’s minimum length.',
  date: new Date('2026-11-03T00:00:00Z'),
  authors: ['dmitrii-balakin'],
  category: 'dsp',
};

describe('the article schema', () => {
  it('accepts an article and fills the defaults', () => {
    const data = frontmatterSchema.parse(frontmatter);
    assert.equal(data.date, '2026-11-03');
    assert.deepEqual(data.tags, []);
    assert.equal(data.featured, false);
  });

  it('refuses unknown fields, authors and categories', () => {
    for (const bad of [
      { ...frontmatter, subtitle: 'x' },
      { ...frontmatter, authors: ['nobody'] },
      { ...frontmatter, authors: [] },
      { ...frontmatter, category: 'news' },
      { ...frontmatter, sequence: 0 },
      { ...frontmatter, description: 'Too short.' },
      { ...frontmatter, cover: { src: './cover.svg' } },
      { ...frontmatter, cover: { src: 'https://example.com/a.png', alt: 'A' } },
      { ...frontmatter, image: './card.svg' },
      { ...frontmatter, draft: true },
    ]) {
      assert.equal(frontmatterSchema.safeParse(bad).success, false);
    }
  });

  it('derives the slug and draft status, and checks dates and tags', () => {
    const schema = postSchema({
      path: 'content/posts/lorem-ipsum/index.mdx',
    });
    const data = schema.parse({ ...frontmatter, tags: ['DSP', 'Filters'] });
    assert.equal(data.slug, 'lorem-ipsum');
    assert.equal(data.draft, false);
    const draft = postSchema({
      path: '/repo/content/drafts/lorem-ipsum/index.mdx',
    }).parse(frontmatter);
    assert.equal(draft.draft, true);
    assert.equal(draft.slug, 'lorem-ipsum');
    assert.equal(
      schema.safeParse({ ...frontmatter, updated: '2026-01-01' }).success,
      false,
    );
    assert.equal(
      schema.safeParse({ ...frontmatter, tags: ['Real time', 'real-time'] })
        .success,
      false,
    );
  });

  it('takes the slug from the folder, and refuses bad or reserved ones', () => {
    assert.equal(slugOf('an-article/index.mdx'), 'an-article');
    assert.throws(() => slugOf('An_Article/index.mdx'), /lowercase/);
    assert.throws(() => slugOf('category/index.mdx'), /uses itself/);
    assert.throws(() => slugOf('an-article.mdx'), /<slug>\/index\.mdx/);
  });

  it('turns tag names into URL segments', () => {
    assert.equal(tagSlug('Real-time safety'), 'real-time-safety');
    assert.equal(tagSlug('  C++ / DSP '), 'c-dsp');
  });
});

describe('reading time', () => {
  it('counts prose and code, not markup', () => {
    const source = [
      '---',
      'title: Not counted',
      '---',
      "import { X } from './x';",
      '## One two',
      '<Callout title="no">three four</Callout>',
      '[five](https://example.com/not-counted) six',
      '$$\na^2 + b^2\n$$',
      '```ts\nconst seven = 8;\n```',
    ].join('\n');
    assert.equal(countWords(source), 10);
  });

  it('is at least a minute', () => {
    assert.equal(readingMinutes('word'), 1);
    assert.equal(readingMinutes('word '.repeat(1100)), 5);
  });
});

function post(slug: string, overrides: Partial<Listed> = {}): Listed {
  return {
    slug,
    title: slug,
    date: '2026-01-01',
    category: 'dsp',
    tags: [],
    featured: false,
    draft: false,
    ...overrides,
  };
}

describe('the library', () => {
  const all = [
    post('old', { date: '2026-01-01', tags: ['Filters'] }),
    post('new', { date: '2026-03-01', category: 'tutorials' }),
    post('mid', { date: '2026-02-01', featured: true, tags: ['filters'] }),
    post('draft', { date: '2026-04-01', draft: true }),
  ];

  it('orders articles newest first', () => {
    assert.deepEqual(
      newestFirst(all).map((p) => p.slug),
      ['draft', 'new', 'mid', 'old'],
    );
  });

  it('uses publication sequence before title for same-day neighbours', () => {
    const first = post('a', { sequence: 1 });
    const second = post('b', { sequence: 2 });
    const listed = newestFirst([first, second]);
    assert.equal(neighbours(listed, 'b').older, first);
    assert.equal(neighbours(listed, 'a').newer, second);
  });

  it('keeps drafts out of editorial content', () => {
    assert.deepEqual(
      editorial(all).map((p) => p.slug),
      ['old', 'new', 'mid'],
    );
  });

  it('leads with the newest featured article, else the newest', () => {
    const listed = newestFirst(all).filter((p) => !p.draft);
    assert.equal(featuredPost(listed)?.slug, 'mid');
    assert.equal(featuredPost(listed.filter((p) => !p.featured))?.slug, 'new');
    assert.equal(featuredPost([]), undefined);
  });

  it('finds neighbours, categories and tags', () => {
    const listed = newestFirst(all).filter((p) => !p.draft);
    assert.deepEqual(neighbours(listed, 'mid'), {
      newer: listed[0],
      older: listed[2],
    });
    assert.deepEqual(neighbours(listed, 'nope'), {});
    assert.deepEqual(usedCategories(listed), ['tutorials', 'dsp']);
    assert.deepEqual(collectTags(listed), [
      { slug: 'filters', name: 'filters', count: 2 },
    ]);
  });

  it('relates articles by category and shared tags', () => {
    const listed = newestFirst(all).filter((p) => !p.draft);
    const old = listed.find((p) => p.slug === 'old')!;
    assert.deepEqual(
      relatedPosts(listed, old).map((p) => p.slug),
      ['mid'],
    );
    assert.deepEqual(relatedPosts(listed, old, 1).length, 1);
  });
});
