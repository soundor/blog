import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import react from '@vitejs/plugin-react';
import { fumadocsMdx } from 'fumadocs-mdx/vite';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { defineConfig } from 'vite';

import { analytics } from './plugins/analytics.ts';
import { listPosts } from './scripts/posts.ts';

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
  ...listPosts()
    .filter((post) => !post.draft)
    .map((post) => ({ path: `/${post.slug}/` })),
];

export default defineConfig({
  plugins: [
    analytics(),
    fumadocsMdx({
      globalOptions: {
        mdxOptions: {
          remarkPlugins: (defaults) => [...defaults, remarkMath],
          // GitHub's themes in the variants whose colours keep WCAG AA
          // contrast on the code blocks' background.
          rehypeCodeOptions: {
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
      prerender: { enabled: true, crawlLinks: true, failOnError: true },
    }),
    react(),
  ],
});
