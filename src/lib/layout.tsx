import type { BaseLayoutProps, LinkItemType } from 'fumadocs-ui/layouts/shared';
import { ExternalLink, Rss } from 'lucide-react';

// The official Soundor logo, unmodified (assets/brand/LICENSE.md). There is
// no Soundor Blog lockup: the publication's name follows it as text.
import logoDark from '../../assets/brand/soundor-logo-on-dark.svg?url';
import logo from '../../assets/brand/soundor-logo.svg?url';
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
    url: `${soundor}/docs`,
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
      <span className="inline-flex items-center gap-2.5">
        {/* The wordmark is outlined in the theme's ink: one file per theme. */}
        <img
          src={logo}
          alt="Soundor"
          width={128}
          height={36}
          className="h-8 w-auto dark:hidden"
        />
        <img
          src={logoDark}
          alt="Soundor"
          width={128}
          height={36}
          className="hidden h-8 w-auto dark:block"
        />
        <span aria-hidden className="h-5 w-px bg-fd-border" />
        <span className="text-[1.0625rem] font-medium tracking-tight">
          Blog
        </span>
      </span>
    ),
  },
  githubUrl: repository,
  links,
  searchToggle: { enabled: false },
} satisfies BaseLayoutProps;
