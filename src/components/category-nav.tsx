import { Link } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

import { categories, type CategoryId, categoryIds } from '../lib/categories';
import { cn } from '../lib/utils';

const item =
  'inline-flex h-9 items-center rounded-sm border-b-2 px-0.5 text-sm whitespace-nowrap transition-colors';
const idle =
  'border-transparent text-fd-muted-foreground hover:text-fd-foreground';
const active = 'border-fd-foreground font-medium text-fd-foreground';

/**
 * The categories as a row of links under the introduction, the current one
 * underlined. It scrolls sideways on a narrow screen rather than wrapping,
 * running to the screen's edges so a cut-off tab shows there is more, and
 * starts scrolled to the current category.
 */
export function CategoryNav({
  current,
}: {
  /** The category being shown; none on the home page. */
  readonly current?: CategoryId;
}) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>('[aria-current]');
    const box = list.current;
    if (!link || !box || box.scrollWidth <= box.clientWidth) return;
    // Only the row scrolls, never the page; the tab keeps the gutter's
    // width (px-6) before it.
    const gutter = 24;
    const offset =
      link.getBoundingClientRect().left - box.getBoundingClientRect().left;
    box.scrollLeft = Math.max(0, box.scrollLeft + offset - gutter);
  }, [current]);

  return (
    <nav aria-label="Categories" className="-mx-6 border-b sm:mx-0">
      <ul
        ref={list}
        className="-mb-px flex gap-6 overflow-x-auto px-6 [scrollbar-width:none] sm:px-0"
      >
        <li className="flex shrink-0">
          <Link
            to="/"
            className={cn(item, current ? idle : active)}
            aria-current={current ? undefined : 'page'}
          >
            All articles
          </Link>
        </li>
        {categoryIds.map((id) => (
          <li key={id} className="flex shrink-0">
            <Link
              to="/category/$category/"
              params={{ category: id }}
              className={cn(item, current === id ? active : idle)}
              aria-current={current === id ? 'page' : undefined}
            >
              {categories[id].title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
