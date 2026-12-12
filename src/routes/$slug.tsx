import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { use } from 'react';

import { getMDXComponents } from '../components/mdx';
import { PostGrid } from '../components/post-list';
import { Badge, eyebrow, PostDate } from '../components/post-parts';
import { CopyLink } from '../components/share';
import {
  ContentsProvider,
  InlineContents,
  SideContents,
  tocItems,
} from '../components/toc';
import { categories } from '../lib/categories';
import { formatList, formatReadingTime } from '../lib/format';
import { neighbours, relatedPosts } from '../lib/library';
import { findPost, type Post, posts } from '../lib/posts';
import { blogPostingJsonLd, breadcrumbJsonLd, pageHead } from '../lib/seo';
import { tagSlug } from '../lib/slug';
import { cn } from '../lib/utils';
import { siteName } from '../site';

import katex from 'katex/dist/katex.min.css?url';

export const Route = createFileRoute('/$slug')({
  loader: async ({ params }) => {
    const post = findPost(params.slug);
    if (!post) throw notFound();
    // The body is its own chunk: loaded here, so the page renders at once.
    await post.entry.preload();
    return { slug: post.slug };
  },
  head: ({ loaderData }) => {
    const post = loaderData && findPost(loaderData.slug);
    if (!post) return {};
    const category = categories[post.category].title;
    const image =
      post.image ?? (isRaster(post.cover?.src) ? post.cover?.src : undefined);
    const head = pageHead({
      title: post.title,
      description: post.description,
      path: post.url,
      noindex: post.placeholder || post.draft,
      image,
      imageAlt: post.image ? undefined : post.cover?.alt,
      article: {
        published: post.date,
        modified: post.updated,
        section: category,
      },
      // Structured data describes real articles only, never placeholders.
      jsonLd:
        post.placeholder || post.draft
          ? []
          : [
              blogPostingJsonLd({
                ...post,
                image,
                section: category,
              }),
              breadcrumbJsonLd([
                { name: siteName, path: '/' },
                { name: category, path: `/category/${post.category}/` },
                { name: post.title, path: post.url },
              ]),
            ],
    });
    // KaTeX's styles, for articles with math: its fonts load only when used.
    return {
      ...head,
      links: [...head.links, { rel: 'stylesheet', href: katex }],
    };
  },
  component: Article,
});

function isRaster(src: string | undefined): src is string {
  return src !== undefined && !src.endsWith('.svg');
}

type Content = Awaited<ReturnType<Post['entry']['load']>>;

/**
 * The article's compiled content. The loader has loaded it, so its promise
 * is settled and the page renders without suspending, as the body does.
 */
function useContent(post: Post): Content {
  const loaded = post.entry.load();
  const settled = loaded as { status?: string; value?: Content };
  return settled.status === 'fulfilled' && settled.value
    ? settled.value
    : use(loaded);
}

function Article() {
  const { slug } = Route.useLoaderData();
  const post = findPost(slug)!;
  const { body: Body, toc: allToc } = useContent(post);
  const toc = tocItems(allToc);
  const { newer, older } = neighbours(posts, post.slug);
  const related = relatedPosts(posts, post);
  const bodyRow = post.cover ? 'xl:row-start-3' : 'xl:row-start-2';

  return (
    <main id="main" className="w-full px-6 pb-24">
      <ContentsProvider toc={toc}>
        <article className="mx-auto grid max-w-[90rem] grid-cols-[minmax(0,44rem)] justify-center gap-x-12 xl:grid-cols-[minmax(0,1fr)_44rem_minmax(0,1fr)]">
          <ArticleHeader post={post} />

          {post.cover && (
            <figure className="mt-10 w-full xl:col-span-3 xl:col-start-1 xl:mx-auto xl:max-w-4xl">
              <div className="aspect-video overflow-hidden rounded-md border bg-fd-muted">
                <img
                  src={post.cover.src}
                  alt={post.cover.alt}
                  width={1600}
                  height={900}
                  fetchPriority="high"
                  decoding="async"
                  className="size-full object-cover"
                />
              </div>
            </figure>
          )}

          {toc.length > 0 && (
            <div className="mt-10 xl:hidden">
              <InlineContents toc={toc} />
            </div>
          )}

          <div
            className={cn(
              'article-body prose mt-10 min-w-0 xl:col-start-2',
              bodyRow,
            )}
          >
            <Body components={getMDXComponents()} />
          </div>

          {toc.length > 0 && (
            <aside
              className={cn('mt-10 hidden xl:col-start-3 xl:block', bodyRow)}
            >
              <SideContents toc={toc} />
            </aside>
          )}

          <ArticleFooter post={post} />

          {(newer || older) && (
            <nav
              aria-label="More articles"
              className="mt-12 grid gap-4 sm:grid-cols-2 xl:col-start-2"
            >
              {older && <Neighbour post={older} direction="older" />}
              {newer && <Neighbour post={newer} direction="newer" />}
            </nav>
          )}
        </article>
      </ContentsProvider>

      {related.length > 0 && (
        <section
          aria-labelledby="related"
          className="mx-auto mt-20 max-w-6xl border-t pt-10"
        >
          <h2
            id="related"
            className="mb-8 text-xl font-semibold tracking-tight"
          >
            Related articles
          </h2>
          <PostGrid posts={related} />
        </section>
      )}
    </main>
  );
}

function ArticleHeader({ post }: { readonly post: Post }) {
  return (
    <header className="pt-8 sm:pt-12 xl:col-start-2">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-fd-muted-foreground hover:text-fd-foreground"
      >
        <ArrowLeft aria-hidden className="size-4" />
        All articles
      </Link>
      <p className="mt-8">
        <Link
          to="/category/$category/"
          params={{ category: post.category }}
          className={cn(eyebrow, 'rounded-sm hover:underline')}
        >
          {categories[post.category].title}
        </Link>
      </p>
      <h1 className="mt-3 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-[2.5rem] sm:leading-[1.15]">
        {post.title}
      </h1>
      <p className="mt-4 text-lg text-pretty text-fd-muted-foreground sm:text-xl">
        {post.description}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-y py-4">
        <div className="text-sm">
          <p className="font-medium">
            {formatList(post.authors.map((author) => author.name))}
          </p>
          <p className="mt-0.5 flex flex-wrap gap-x-2 text-fd-muted-foreground">
            <span>
              <PostDate day={post.date} />
            </span>
            {post.updated && (
              <>
                <span aria-hidden>·</span>
                <span>
                  Updated <PostDate day={post.updated} />
                </span>
              </>
            )}
            <span aria-hidden>·</span>
            <span>{formatReadingTime(post.readingTime)}</span>
            {post.draft && <Badge>Draft</Badge>}
          </p>
        </div>
        <CopyLink path={post.url} />
      </div>
    </header>
  );
}

function ArticleFooter({ post }: { readonly post: Post }) {
  return (
    <footer className="mt-16 border-t pt-6 text-sm xl:col-start-2">
      {post.tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="me-1 text-fd-muted-foreground">Tags</span>
          <ul className="contents">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  to="/tag/$tag/"
                  params={{ tag: tagSlug(tag) }}
                  className="inline-flex h-7 items-center rounded-md border px-2.5 text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-6 text-xs leading-relaxed text-fd-muted-foreground">
        The text and illustrations of this article are licensed under{' '}
        <a
          className="underline underline-offset-2 hover:text-fd-foreground"
          href="https://creativecommons.org/licenses/by-nc-nd/4.0/"
          rel="license"
        >
          CC BY-NC-ND 4.0
        </a>
        ; its code examples under the{' '}
        <a
          className="underline underline-offset-2 hover:text-fd-foreground"
          href="https://github.com/soundor/blog/blob/main/LICENSING.md"
        >
          MIT License
        </a>
        .
      </p>
    </footer>
  );
}

function Neighbour({
  post,
  direction,
}: {
  readonly post: Post;
  readonly direction: 'newer' | 'older';
}) {
  const newer = direction === 'newer';
  return (
    <Link
      to="/$slug/"
      params={{ slug: post.slug }}
      rel={newer ? 'next' : 'prev'}
      className={cn(
        'group flex flex-col gap-1.5 rounded-md border p-4 transition-colors hover:bg-fd-accent/60',
        newer && 'sm:col-start-2 sm:items-end sm:text-end',
      )}
    >
      <span className="inline-flex items-center gap-1.5 text-xs text-fd-muted-foreground">
        {!newer && <ArrowLeft aria-hidden className="size-3.5" />}
        {newer ? 'Newer article' : 'Older article'}
        {newer && <ArrowRight aria-hidden className="size-3.5" />}
      </span>
      <span className="font-medium text-balance group-hover:underline group-hover:underline-offset-4">
        {post.title}
      </span>
    </Link>
  );
}
