import { createFileRoute, notFound } from '@tanstack/react-router';

import { CategoryNav } from '../../components/category-nav';
import { EmptyListing } from '../../components/empty-listing';
import { PostRows } from '../../components/post-list';
import { categories, type CategoryId } from '../../lib/categories';
import { editorial } from '../../lib/library';
import { posts } from '../../lib/posts';
import { breadcrumbJsonLd, pageHead } from '../../lib/seo';
import { siteName } from '../../site';

function isCategory(id: string): id is CategoryId {
  return Object.hasOwn(categories, id);
}

export const Route = createFileRoute('/category/$category')({
  loader: ({ params }) => {
    if (!isCategory(params.category)) throw notFound();
    return { category: params.category };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { category } = loaderData;
    const listed = posts.filter((post) => post.category === category);
    const path = `/category/${category}/`;
    const real = editorial(listed).length > 0;
    return pageHead({
      title: categories[category].title,
      description: categories[category].description,
      path,
      // A category of placeholders, or of nothing, is no page to find.
      noindex: !real,
      jsonLd: real
        ? [
            breadcrumbJsonLd([
              { name: siteName, path: '/' },
              { name: categories[category].title, path },
            ]),
          ]
        : [],
    });
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { category } = Route.useLoaderData();
  const listed = posts.filter((post) => post.category === category);
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-6 pb-24">
      <header className="pt-12 pb-8 sm:pt-16">
        <p className="font-mono text-xs font-medium tracking-wider text-fd-muted-foreground uppercase">
          Category
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          {categories[category].title}
        </h1>
        <p className="mt-3 max-w-2xl text-fd-muted-foreground sm:text-lg">
          {categories[category].description}
        </p>
      </header>
      <CategoryNav current={category} />
      <div className="mt-10">
        {listed.length > 0 ? (
          <PostRows posts={listed} headingLevel={2} />
        ) : (
          <EmptyListing>
            No articles have been published in this category yet.
          </EmptyListing>
        )}
      </div>
    </main>
  );
}
