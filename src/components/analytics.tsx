import { useEffect } from 'react';

import { siteHostname } from '../site';

declare const __UMAMI_WEBSITE_ID__: string | null;

declare global {
  interface Window {
    umami?: {
      track: (event: string, data: Record<string, string>) => Promise<void>;
    };
  }
}

/** Links to GitHub, counted as the other Soundor sites count them. */
function trackClick(event: MouseEvent) {
  if (!window.umami || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[href]');
  if (!link || (link.protocol !== 'https:' && link.protocol !== 'http:'))
    return;
  const { hostname, pathname } = link;
  if (hostname === 'github.com' || hostname.endsWith('.github.com')) {
    // Sent at once: Umami uses keepalive, so the link need not wait.
    void window.umami.track('github_click', {
      destination: hostname + pathname,
    });
  }
}

/**
 * Umami's tracker, when the build had a website ID (`plugins/analytics.ts`):
 * page views and GitHub link clicks, nothing else. It sets no cookies, leaves
 * out query strings and fragments, counts only the production hostname, and
 * does nothing in a browser that sends Do Not Track.
 */
export function Analytics() {
  const id = __UMAMI_WEBSITE_ID__;
  useEffect(() => {
    if (id === null) return;
    const middleClick = (event: MouseEvent) => {
      if (event.button === 1) trackClick(event);
    };
    document.addEventListener('click', trackClick, true);
    document.addEventListener('auxclick', middleClick, true);
    return () => {
      document.removeEventListener('click', trackClick, true);
      document.removeEventListener('auxclick', middleClick, true);
    };
  }, [id]);

  if (id === null) {
    return null;
  }
  return (
    <script
      defer
      src="https://cloud.umami.is/script.js"
      data-website-id={id}
      data-domains={siteHostname}
      data-exclude-search="true"
      data-exclude-hash="true"
      data-do-not-track="true"
    />
  );
}
