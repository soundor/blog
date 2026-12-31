import { Link } from '@tanstack/react-router';

import { repository, soundor } from '../site';

/** The year the copyright starts, as in the repository's LICENSE. */
const firstYear = 2026;
/** The year the page was built: the site is rebuilt with every change. */
const year = new Date().getFullYear();
const years = year > firstYear ? `${firstYear}–${year}` : `${firstYear}`;

const link =
  'rounded-sm hover:text-fd-foreground focus-visible:text-fd-foreground';

const licensing = `${repository}/blob/main/LICENSING.md`;

/**
 * Every page's footer, as on the other Soundor sites: what the site is, its
 * links, then the legal line with the licences and the Soundor-wide Privacy
 * Policy and Brand Guidelines.
 */
export function SiteFooter() {
  return (
    <footer role="contentinfo" className="mt-auto border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-8 text-sm text-fd-muted-foreground">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p>Articles on audio software, from the Soundor project.</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link className={link} to="/">
              Articles
            </Link>
            <a className={link} href="/rss.xml">
              RSS
            </a>
            <a className={link} href={`${soundor}/`}>
              Soundor
            </a>
            <a className={link} href={`${soundor}/docs/`}>
              Documentation
            </a>
            <a className={link} href={repository}>
              GitHub
            </a>
          </nav>
        </div>
        <div className="flex flex-col gap-2 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p>
            © <span suppressHydrationWarning>{years}</span> Dmitrii Balakin.
            Articles are licensed under{' '}
            <a
              className={`underline underline-offset-2 ${link}`}
              href="https://creativecommons.org/licenses/by-nc-nd/4.0/"
              rel="license"
            >
              CC BY-NC-ND 4.0
            </a>
            ; code examples and the site’s code under the{' '}
            <a
              className={`underline underline-offset-2 ${link}`}
              href={`${repository}/blob/main/LICENSE`}
            >
              MIT License
            </a>
            .
          </p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-1">
            <a className={link} href={licensing}>
              Licensing
            </a>
            <a className={link} href={`${soundor}/privacy/`}>
              Privacy
            </a>
            <a className={link} href={`${soundor}/brand/`}>
              Brand
            </a>
            <a
              className={link}
              href={`${import.meta.env.BASE_URL}licenses/THIRD-PARTY-NOTICES.txt`}
            >
              Third-party notices
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
