import { categories } from '../lib/categories';
import type { Post } from '../lib/posts';
import { cn } from '../lib/utils';
import {
  CategoryName,
  Cover,
  eyebrow,
  PostMeta,
  TitleLink,
} from './post-parts';

/** The article a listing leads with: its cover beside its title, larger than the rest. */
export function FeaturedPost({ post }: { readonly post: Post }) {
  return (
    <article
      className={cn(
        'group relative grid gap-6',
        post.cover && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10',
      )}
    >
      <Cover post={post} eager sizes="(min-width: 1024px) 640px, 100vw" />
      <div className="flex flex-col justify-center">
        <p className={eyebrow}>
          Featured
          <span aria-hidden className="mx-2 text-fd-muted-foreground">
            /
          </span>
          <span className="sr-only">, </span>
          {categories[post.category].title}
        </p>
        <h2
          className={cn(
            'mt-3 font-semibold tracking-tight text-balance',
            post.cover
              ? 'text-2xl leading-tight sm:text-3xl'
              : 'max-w-3xl text-3xl leading-tight sm:text-4xl',
          )}
        >
          <TitleLink post={post} />
        </h2>
        <p className="mt-3 max-w-2xl text-pretty text-fd-muted-foreground sm:text-lg">
          {post.description}
        </p>
        <PostMeta post={post} className="mt-5" />
      </div>
    </article>
  );
}

/** Articles as cards: cover, category, title, summary and date. */
export function PostGrid({
  posts,
  headingLevel = 3,
}: {
  readonly posts: readonly Post[];
  readonly headingLevel?: 2 | 3;
}) {
  const Heading = `h${headingLevel}` as const;
  // Covers only when every card has one, so a row's titles line up.
  const covers = posts.every((post) => post.cover);
  // The cards fill the row: one spans it, with its cover beside the text;
  // two share it; three or more go three to a row.
  const single = posts.length === 1;
  return (
    <ul
      className={cn(
        'grid gap-x-8 gap-y-10',
        posts.length === 2 && 'sm:grid-cols-2',
        posts.length > 2 && 'sm:grid-cols-2 lg:grid-cols-3',
      )}
    >
      {posts.map((post) => (
        <li key={post.slug}>
          <article
            className={cn(
              'group relative h-full',
              single && covers
                ? 'grid gap-x-8 sm:grid-cols-2'
                : 'flex flex-col',
            )}
          >
            {covers && (
              <Cover
                post={post}
                className="mb-4"
                sizes={
                  posts.length > 2
                    ? '(min-width: 1024px) 352px, (min-width: 640px) 50vw, 100vw'
                    : '(min-width: 1152px) 536px, (min-width: 640px) 50vw, 100vw'
                }
              />
            )}
            <div className={cn('flex flex-col', single && 'max-w-3xl')}>
              <CategoryName post={post} />
              <Heading className="mt-2 text-lg leading-snug font-semibold tracking-tight">
                <TitleLink post={post} />
              </Heading>
              <p
                className={cn(
                  'mt-2 text-sm text-pretty text-fd-muted-foreground',
                  !single && 'line-clamp-3',
                )}
              >
                {post.description}
              </p>
              <PostMeta post={post} authors={false} className="mt-3" />
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}

/**
 * Articles as a compact list, one row each: date, then category, title and
 * summary, with a small cover at the end on wider screens. For long lists.
 */
export function PostRows({
  posts,
  headingLevel = 3,
}: {
  readonly posts: readonly Post[];
  readonly headingLevel?: 2 | 3;
}) {
  const Heading = `h${headingLevel}` as const;
  return (
    <ul className="divide-y border-y">
      {posts.map((post) => (
        <li key={post.slug}>
          <article className="group relative grid gap-x-8 gap-y-2 py-6 sm:grid-cols-[9rem_minmax(0,1fr)] md:grid-cols-[9rem_minmax(0,1fr)_10rem]">
            <PostMeta
              post={post}
              authors={false}
              className="sm:flex-col sm:items-start sm:gap-y-1 sm:[&>span>span[aria-hidden]]:hidden"
            />
            <div>
              <CategoryName post={post} />
              <Heading className="mt-1.5 text-lg leading-snug font-semibold tracking-tight">
                <TitleLink post={post} />
              </Heading>
              <p className="mt-1.5 max-w-2xl text-sm text-pretty text-fd-muted-foreground">
                {post.description}
              </p>
            </div>
            {post.cover && (
              <Cover post={post} sizes="160px" className="hidden md:block" />
            )}
          </article>
        </li>
      ))}
    </ul>
  );
}
