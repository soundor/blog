import { Check, Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { absolute } from '../site';

/** Copies the article's canonical address, saying so for a moment. */
export function CopyLink({ path }: { readonly path: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(absolute(path)).then(() => {
          setCopied(true);
        });
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
    >
      {copied ? (
        <Check aria-hidden className="size-3.5" />
      ) : (
        <Link2 aria-hidden className="size-3.5" />
      )}
      <span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
    </button>
  );
}
