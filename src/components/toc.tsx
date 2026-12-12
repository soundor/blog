import type { TOCItemType } from 'fumadocs-core/toc';
import { InlineTOC } from 'fumadocs-ui/components/inline-toc';
import { TOCProvider, TOCScrollArea } from 'fumadocs-ui/components/toc';
import { TOCItem, TOCItems } from 'fumadocs-ui/components/toc/default';
import { Text } from 'lucide-react';
import type { ReactNode } from 'react';

/** The article's sections and subsections; deeper headings stay out of it. */
export function tocItems(toc: readonly TOCItemType[]): TOCItemType[] {
  return toc.filter((item) => item.depth <= 3);
}

/** Tracks which section is being read, for the contents beside the article. */
export function ContentsProvider({
  toc,
  children,
}: {
  readonly toc: TOCItemType[];
  readonly children: ReactNode;
}) {
  return <TOCProvider toc={toc}>{children}</TOCProvider>;
}

/**
 * The contents beside the article on wide screens, sticky under the header,
 * the section being read marked as the docs sites mark it.
 */
export function SideContents({ toc }: { readonly toc: TOCItemType[] }) {
  return (
    <nav
      aria-labelledby="contents-title"
      className="sticky top-20 flex max-h-[calc(100dvh-6rem)] flex-col"
    >
      <h2
        id="contents-title"
        className="inline-flex items-center gap-1.5 text-sm text-fd-muted-foreground"
      >
        <Text aria-hidden className="size-4" />
        On this page
      </h2>
      <TOCScrollArea className="ms-px">
        <TOCItems>
          {toc.map((item) => (
            <TOCItem key={item.url} item={item} />
          ))}
        </TOCItems>
      </TOCScrollArea>
    </nav>
  );
}

/** The contents above the article on smaller screens: closed until asked for. */
export function InlineContents({ toc }: { readonly toc: TOCItemType[] }) {
  return (
    <nav aria-label="On this page">
      <InlineTOC items={toc}>On this page</InlineTOC>
    </nav>
  );
}
