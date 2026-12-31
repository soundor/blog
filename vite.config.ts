import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { rehypeCodeDefaultOptions } from 'fumadocs-core/mdx-plugins/rehype-code';
import { fumadocsMdx } from 'fumadocs-mdx/vite';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { defineConfig } from 'vite';

import { analytics } from './plugins/analytics.ts';
import { articleData } from './plugins/article-data.ts';
import { notices } from './plugins/notices.ts';
import { listPosts } from './scripts/posts.ts';
import { derived } from './src/lib/derived.ts';

// blog.soundor.dev: Fumadocs on TanStack Start, prerendered to a static site
// in dist/client. Every page is listed here or reached from one by its links,
// and a page that fails to render fails the build.
const pages = [
  { path: '/' },
  // GitHub Pages serves 404.html for every address without a file.
  { path: '/404', prerender: { outputPath: '/404.html' } },
  { path: '/rss.xml' },
  { path: '/sitemap.xml' },
  { path: '/robots.txt' },
  { path: '/llms.txt' },
  { path: '/llms-full.txt' },
  ...listPosts()
    .filter((post) => !post.draft)
    .flatMap((post) => [
      { path: `/${post.slug}/` },
      { path: `/${post.slug}.md` },
    ]),
];

export default defineConfig({
  plugins: [
    analytics(),
    notices(),
    articleData(derived),
    fumadocsMdx({
      globalOptions: {
        mdxOptions: {
          remarkPlugins: (defaults) => [...defaults, remarkMath],
          // GitHub's themes in the variants whose colours keep WCAG AA
          // contrast on the code blocks' background.
          rehypeCodeOptions: {
            transformers: [
              ...(rehypeCodeDefaultOptions.transformers ?? []),
              {
                // Fumadocs' copy button should skip deleted lines in Shiki diffs.
                code(code) {
                  for (const line of code.children) {
                    if (line.type !== 'element') continue;
                    const classes = line.properties.class;
                    if (
                      Array.isArray(classes) &&
                      classes.includes('diff') &&
                      classes.includes('remove')
                    ) {
                      this.addClassToHast(line, 'nd-copy-ignore');
                    }
                  }
                },
              },
            ],
            themes: {
              light: 'github-light-high-contrast',
              dark: 'github-dark-default',
            },
          },
          // KaTeX before Fumadocs' own, so code highlighting skips the math.
          rehypePlugins: (defaults) => [rehypeKatex, ...defaults],
        },
      },
    }),
    tailwindcss(),
    tanstackStart({
      pages,
      prerender: {
        enabled: true,
        crawlLinks: true,
        failOnError: true,
        filter: ({ path }) => !path.startsWith('/licenses/'),
      },
    }),
    react(),
  ],
});
