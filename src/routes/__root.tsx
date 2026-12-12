import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from '@tanstack/react-router';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { RootProvider } from 'fumadocs-ui/provider/tanstack';
import type { ComponentProps } from 'react';

import { Analytics } from '../components/analytics';
import { NotFound } from '../components/not-found';
import { PreviewNotice } from '../components/preview-notice';
import { SiteFooter } from '../components/site-footer';
import { layoutOptions } from '../lib/layout';
import { language, siteName } from '../site';

import styles from '../styles.css?url';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { property: 'og:site_name', content: siteName },
      { property: 'og:locale', content: 'en_US' },
      { name: 'color-scheme', content: 'light dark' },
    ],
    links: [
      { rel: 'stylesheet', href: styles },
      { rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: siteName,
        href: '/rss.xml',
      },
    ],
  }),
  component: Root,
  notFoundComponent: NotFound,
});

/**
 * The layout's container without its `<main>`: each page has its own, after
 * the header rather than around it.
 */
function Container(props: ComponentProps<'main'>) {
  return (
    <div
      {...(props as ComponentProps<'div'>)}
      className="flex min-h-dvh flex-1 flex-col [--fd-layout-width:1400px]"
    />
  );
}

function Root() {
  return (
    <html lang={language} suppressHydrationWarning>
      <head>
        <HeadContent />
        <Analytics />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-fd-background focus:px-3 focus:py-2 focus:text-sm focus:shadow"
        >
          Skip to content
        </a>
        <RootProvider search={{ enabled: false }}>
          <HomeLayout {...layoutOptions} slots={{ container: Container }}>
            <PreviewNotice />
            <Outlet />
            <SiteFooter />
          </HomeLayout>
        </RootProvider>
        <Scripts />
      </body>
    </html>
  );
}
