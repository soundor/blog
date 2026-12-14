import { ExternalLink, Play } from 'lucide-react';

/**
 * A video on another site, as an ordinary link: a thumbnail served with the
 * article, a title, and nothing loaded from the video's site until the
 * reader follows the link, which opens in a new tab.
 */
export function VideoCard({
  href,
  title,
  thumbnail,
  site,
}: {
  readonly href: string;
  readonly title: string;
  /** A file beside the article, imported in its MDX: 16:9. */
  readonly thumbnail: string;
  /** Where the link goes, as the reader knows it: `YouTube`. */
  readonly site: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="not-prose group my-6 block overflow-hidden rounded-md border bg-fd-card no-underline transition-colors hover:bg-fd-accent/50"
    >
      <span className="relative block aspect-video overflow-hidden bg-fd-muted">
        <img
          src={thumbnail}
          alt=""
          width={1280}
          height={720}
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid size-16 place-items-center rounded-full bg-black/70 text-white shadow-lg transition-transform group-hover:scale-105 motion-reduce:transition-none">
            <Play aria-hidden className="ml-1 size-7 fill-current" />
          </span>
        </span>
      </span>
      <span className="flex items-center justify-between gap-4 p-4">
        <span className="leading-snug font-medium text-fd-foreground">
          {title}
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-sm text-fd-muted-foreground">
          {site}
          <ExternalLink aria-hidden className="size-4" />
          <span className="sr-only">(opens in a new tab)</span>
        </span>
      </span>
    </a>
  );
}
