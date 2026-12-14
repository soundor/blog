import type { BaseLayoutProps, LinkItemType } from 'fumadocs-ui/layouts/shared';
import { ExternalLink, Rss } from 'lucide-react';

import logoDark from '../../assets/brand/soundor-blog-logo-on-dark.svg?url';
import logo from '../../assets/brand/soundor-blog-logo.svg?url';
import { repository, soundor } from '../site';
import { categories, categoryIds } from './categories';

/** A link to another Soundor site, marked as leaving this one. */
function External({ children }: { readonly children: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      {children}
      <ExternalLink aria-hidden className="size-3" />
    </span>
  );
}

const links: LinkItemType[] = [
  {
    type: 'menu',
    text: 'Categories',
    items: categoryIds.map((id) => ({
      text: categories[id].title,
      description: categories[id].description,
      url: `/category/${id}/`,
    })),
  },
  { text: <External>Soundor</External>, url: `${soundor}/`, external: true },
  {
    text: <External>Docs</External>,
    url: `${soundor}/docs/`,
    external: true,
  },
  {
    type: 'icon',
    label: 'RSS feed',
    text: 'RSS',
    icon: <Rss />,
    url: '/rss.xml',
    external: true,
  },
];

export const layoutOptions = {
  nav: {
    title: (
      <>
        <img
          src={logo}
          alt="Soundor Blog"
          width={93}
          height={40}
          className="h-10 w-auto dark:hidden"
        />
        <img
          src={logoDark}
          alt="Soundor Blog"
          width={93}
          height={40}
          className="hidden h-10 w-auto dark:block"
        />
      </>
    ),
  },
  githubUrl: repository,
  links,
  searchToggle: { enabled: false },
} satisfies BaseLayoutProps;
