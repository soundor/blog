import { createFileRoute } from '@tanstack/react-router';

import { CategoryNav } from '../components/category-nav';
import { EmptyListing } from '../components/empty-listing';
import { FeaturedPost, PostGrid, PostRows } from '../components/post-list';
import { featuredPost } from '../lib/library';
import { posts } from '../lib/posts';
import { pageHead } from '../lib/seo';
import { siteDescription, siteName } from '../site';

export const Route = createFileRoute('/')({
  head: () =>
    pageHead({
      title: `${siteName}: audio plugin development, DSP and audio engineering`,
      description: siteDescription,
      path: '/',
    }),
  component: Home,
});

/** How many articles follow the featured one as cards, before the list. */
const cards = 3;

function Home() {
  const featured = featuredPost(posts);
  const rest = posts.filter((post) => post !== featured);
  const grid = rest.slice(0, cards);
  const list = rest.slice(cards);

  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-6 pb-24">
      <header className="pt-12 pb-8 sm:pt-16">
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Soundor Blog
        </h1>
        <p className="mt-3 max-w-2xl text-pretty text-fd-muted-foreground sm:text-lg">
          Technical articles on audio plugin development, digital signal
          processing and audio engineering, and on the tools, from TypeScript
          and Rust to AI coding agents, that modern audio software is built
          with.
        </p>
      </header>

      <CategoryNav />

      {featured ? (
        <>
          <section aria-label="Featured article" className="py-10 sm:py-12">
            <FeaturedPost post={featured} />
          </section>
          {grid.length > 0 && (
            <section aria-labelledby="latest" className="border-t pt-10">
              <h2 id="latest" className="sr-only">
                Latest articles
              </h2>
              <PostGrid posts={grid} />
            </section>
          )}
          {list.length > 0 && (
            <section aria-labelledby="more" className="mt-16">
              <h2
                id="more"
                className="mb-2 text-sm font-medium text-fd-muted-foreground"
              >
                More articles
              </h2>
              <PostRows posts={list} />
            </section>
          )}
        </>
      ) : (
        <EmptyListing />
      )}
    </main>
  );
}
