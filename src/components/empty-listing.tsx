import { Rss } from 'lucide-react';

/** A listing with no articles in it yet. */
export function EmptyListing({
  children = 'No articles have been published here yet.',
}: {
  readonly children?: string;
}) {
  return (
    <div className="my-12 flex flex-col items-start gap-3 rounded-md border border-dashed px-6 py-10 text-fd-muted-foreground">
      <p>{children}</p>
      <a
        href="/rss.xml"
        className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-fd-foreground hover:underline hover:underline-offset-4"
      >
        <Rss aria-hidden className="size-4" />
        Follow the RSS feed for new articles
      </a>
    </div>
  );
}
