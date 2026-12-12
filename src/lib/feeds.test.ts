import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { robots, rss, sitemap } from './feeds.ts';

describe('the feed', () => {
  it('lists items with escaped text', () => {
    const xml = rss([
      {
        url: '/a-b/',
        title: 'A & <B>',
        description: 'Lorem "ipsum"',
        date: '2026-11-03',
        category: 'DSP',
        authors: ['Placeholder Author'],
      },
    ]);
    assert.match(xml, /<title>A &amp; &lt;B&gt;<\/title>/);
    assert.match(xml, /<link>https:\/\/blog\.soundor\.dev\/a-b\/<\/link>/);
    assert.match(xml, /<pubDate>Tue, 03 Nov 2026 00:00:00 GMT<\/pubDate>/);
    assert.match(xml, /<dc:creator>Placeholder Author<\/dc:creator>/);
  });

  it('is a valid empty channel without items', () => {
    const xml = rss([]);
    assert.match(xml, /<channel>/);
    assert.doesNotMatch(xml, /<item>|lastBuildDate/);
  });
});

describe('the sitemap and robots.txt', () => {
  it('lists absolute URLs', () => {
    assert.match(
      sitemap([{ path: '/a/', lastModified: '2026-11-03' }]),
      /<url><loc>https:\/\/blog\.soundor\.dev\/a\/<\/loc><lastmod>2026-11-03<\/lastmod><\/url>/,
    );
  });

  it('names the sitemap only after launch, and never blocks crawling', () => {
    assert.doesNotMatch(robots(false), /Sitemap|Disallow: \//);
    assert.match(
      robots(true),
      /Sitemap: https:\/\/blog\.soundor\.dev\/sitemap\.xml/,
    );
  });
});
