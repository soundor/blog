import { Check, Copy, MessageSquareText } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';

/**
 * A prompt to give a coding agent, in the reader's words rather than code:
 * set apart from code blocks, with a button that copies its text.
 */
export function Prompt({
  title = 'Prompt',
  children,
}: {
  readonly title?: string;
  readonly children: ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = body.current?.innerText.trim();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Without clipboard access, the text can still be selected by hand.
    }
  }

  return (
    <figure className="my-6 overflow-hidden rounded-md border bg-fd-card">
      <figcaption className="flex items-center justify-between gap-2 border-b bg-fd-muted/50 py-1 pr-1 pl-4 text-sm font-medium">
        <span className="flex items-center gap-2">
          <MessageSquareText
            aria-hidden
            className="size-4 text-fd-muted-foreground"
          />
          {title}
        </span>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-accent-foreground"
        >
          {copied ? (
            <Check aria-hidden className="size-4" />
          ) : (
            <Copy aria-hidden className="size-4" />
          )}
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </figcaption>
      <div
        ref={body}
        className="px-4 [&>p]:my-3 [&>p:first-child]:mt-4 [&>p:last-child]:mb-4"
      >
        {children}
      </div>
    </figure>
  );
}
