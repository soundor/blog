import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

import { PostRows } from '../../components/post-list';
import { collectTags } from '../../lib/library';
import { posts } from '../../lib/posts';
import { pageHead } from '../../lib/seo';
import { tagSlug } from '../../lib/slug';

export const Route = createFileRoute('/tag/$tag')({
  loader: ({ params }) => {
    const tag = collectTags(posts).find((tag) => tag.slug === params.tag);
    if (!tag) throw notFound();
    return { tag };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { tag } = loaderData;
    return pageHead({
      title: `Articles tagged “${tag.name}”`,
      description: `Soundor Blog articles about ${tag.name}.`,
      path: `/tag/${tag.slug}/`,
      // Tag pages repeat the articles' summaries: followed, not indexed.
      noindex: true,
    });
  },
  component: TagPage,
});

function TagPage() {
  const { tag } = Route.useLoaderData();
  const listed = posts.filter((post) =>
    post.tags.some((name) => tagSlug(name) === tag.slug),
  );
  return (
    <main id="main" className="mx-auto w-full max-w-6xl px-6 pb-24">
      <header className="pt-12 pb-8 sm:pt-16">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm text-fd-muted-foreground hover:text-fd-foreground"
        >
          <ArrowLeft aria-hidden className="size-4" />
          All articles
        </Link>
        <p className="mt-6 font-mono text-xs font-medium tracking-wider text-fd-muted-foreground uppercase">
          Tag
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          {tag.name}
        </h1>
        <p className="mt-3 text-fd-muted-foreground">
          {listed.length === 1 ? '1 article' : `${listed.length} articles`}
        </p>
      </header>
      <PostRows posts={listed} headingLevel={2} />
    </main>
  );
}
