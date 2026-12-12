import { Link } from '@tanstack/react-router';

import { categories, type CategoryId, categoryIds } from '../lib/categories';
import { cn } from '../lib/utils';

const item =
  'inline-flex h-9 shrink-0 items-center rounded-sm border-b-2 px-0.5 text-sm transition-colors';
const idle =
  'border-transparent text-fd-muted-foreground hover:text-fd-foreground';
const active = 'border-fd-foreground font-medium text-fd-foreground';

/**
 * The categories as a row of links under the introduction, the current one
 * underlined. It scrolls sideways on a narrow screen rather than wrapping.
 */
export function CategoryNav({
  current,
}: {
  /** The category being shown; none on the home page. */
  readonly current?: CategoryId;
}) {
  return (
    <nav aria-label="Categories" className="border-b">
      <ul className="-mb-px flex gap-6 overflow-x-auto [scrollbar-width:none]">
        <li className="flex">
          <Link
            to="/"
            className={cn(item, current ? idle : active)}
            aria-current={current ? undefined : 'page'}
          >
            All articles
          </Link>
        </li>
        {categoryIds.map((id) => (
          <li key={id} className="flex">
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
