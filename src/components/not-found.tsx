import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';

/** The page for an address that has nothing: also the site's 404.html. */
export function NotFound() {
  return (
    <main
      id="main"
      data-not-found=""
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start px-6 py-24 sm:py-32"
    >
      <p className="font-mono text-xs font-medium tracking-wider text-brand uppercase">
        404
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-xl text-fd-muted-foreground">
        There is no article or page at this address. It may have moved, or the
        link may be mistyped.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium hover:underline hover:underline-offset-4"
      >
        <ArrowLeft aria-hidden className="size-4" />
        All articles
      </Link>
    </main>
  );
}
