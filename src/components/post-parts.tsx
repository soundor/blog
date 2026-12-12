import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { categories } from '../lib/categories';
import { formatDate, formatList, formatReadingTime } from '../lib/format';
import type { Post } from '../lib/posts';
import { cn } from '../lib/utils';

/** The small uppercase line over a title: an article's category. */
export const eyebrow =
  'font-mono text-xs font-medium tracking-wider text-brand uppercase';

export function PostDate({ day }: { readonly day: string }) {
  return <time dateTime={day}>{formatDate(day)}</time>;
}

/** Authors, date and reading time, in one line that wraps. */
export function PostMeta({
  post,
  authors = true,
  className,
}: {
  readonly post: Post;
  readonly authors?: boolean;
  readonly className?: string;
}) {
  const parts: ReactNode[] = [
    ...(authors
      ? [
          <span key="authors">
            {formatList(post.authors.map((author) => author.name))}
          </span>,
        ]
      : []),
    <PostDate key="date" day={post.date} />,
    <span key="time">{formatReadingTime(post.readingTime)}</span>,
  ];
  return (
    <p
      className={cn(
        'flex flex-wrap items-center gap-x-2 text-sm text-fd-muted-foreground',
        className,
      )}
    >
      {parts.map((part, index) => (
        <span key={index} className="inline-flex items-center gap-x-2">
          {index > 0 && <span aria-hidden>·</span>}
          {part}
        </span>
      ))}
      {post.draft && <Badge>Draft</Badge>}
    </p>
  );
}

export function Badge({ children }: { readonly children: ReactNode }) {
  return (
    <span className="rounded-sm border border-dashed px-1.5 font-mono text-[0.6875rem] tracking-wide uppercase">
      {children}
    </span>
  );
}

/**
 * An article's cover, at a fixed 16:9 frame so nothing moves as it loads.
 * The home page's first cover loads at once; the rest when scrolled near.
 */
export function Cover({
  post,
  eager = false,
  sizes,
  className,
}: {
  readonly post: Post;
  readonly eager?: boolean;
  readonly sizes?: string;
  readonly className?: string;
}) {
  if (!post.cover) return null;
  return (
    <div
      className={cn(
        'aspect-video overflow-hidden rounded-md border bg-fd-muted',
        className,
      )}
    >
      <img
        src={post.cover.src}
        alt={post.cover.alt}
        width={1600}
        height={900}
        sizes={sizes}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
        className="size-full object-cover"
      />
    </div>
  );
}

/**
 * A link to the article that covers its whole card (its `after`), so the
 * card is one link with the title as its name.
 */
export function TitleLink({
  post,
  className,
}: {
  readonly post: Post;
  readonly className?: string;
}) {
  return (
    <Link
      to="/$slug/"
      params={{ slug: post.slug }}
      className={cn(
        'rounded-sm text-balance after:absolute after:inset-0 after:content-[""] group-hover:underline group-hover:decoration-fd-muted-foreground/50 group-hover:underline-offset-4',
        className,
      )}
    >
      {post.title}
    </Link>
  );
}

export function CategoryName({ post }: { readonly post: Post }) {
  return <p className={eyebrow}>{categories[post.category].title}</p>;
}
