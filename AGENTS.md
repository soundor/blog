# AGENTS.md

This file provides guidance to coding agents (Claude Code, Codex, Cursor and
others) when working in this repository.

## What this repository is

`soundor/blog`: the Soundor Blog, [blog.soundor.dev](https://blog.soundor.dev),
a technical publication on audio plugin development, DSP and audio
engineering. One private package at the repository root: Fumadocs MDX on
TanStack Start, prerendered to a static site and deployed to GitHub Pages.
No workspace, no published package, no server, no CMS.

- `content/posts/<slug>/index.mdx`: the articles, each in its own folder
  with its images. The folder name is the URL: `/<slug>/`.
- `content/drafts/<slug>/index.mdx`: drafts, same format; `pnpm dev` shows
  them, a build never compiles them.
- `src/site.ts`: the site's name, URL and launch state (`launched`).
- `src/lib/`: the content schema (`schema.ts`), authors (`authors.ts`),
  categories (`categories.ts`), what is derived from the articles
  (`library.ts`, `posts.ts`), metadata (`seo.ts`), feed and sitemap
  (`feeds.ts`).
- `src/routes/`: `/`, `/$slug/`, `/category/$category/`, `/tag/$tag/`, `/404`
  (written to `404.html`), and the prerendered `rss.xml`, `sitemap.xml` and
  `robots.txt`.
- `src/components/`: the layout parts; `mdx.tsx` lists the components an
  article can use.
- `scripts/check-site.ts`: checks the built site after every build.
- `examples/<name>/`: complete Soundor plugin projects, with the VST3 and
  web runtimes. `pnpm build:examples` builds each one's web runtime into
  `public/examples/<name>/` (generated, never committed), the player an
  article embeds.

## Commands

pnpm 12 and Node 24, through Corepack.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm build:examples   # before dev and build; needs Rust and wasm32-unknown-unknown
pnpm check            # format, lint, test, build, typecheck: what CI's Check job runs
pnpm typecheck        # after a build or dev run, which generate src/routeTree.gen.ts
pnpm dev              # live reload, drafts included
pnpm build            # prerender to dist/client, then scripts/check-site.ts
pnpm preview          # serve dist/client as GitHub Pages does (404.html, redirects, gzip)
pnpm test             # node --test: src/**/*.test.ts, scripts/**/*.test.ts
pnpm format:fix
pnpm lint:fix
```

Run `pnpm check` before finishing a change. A change to the layout is not
finished until you have looked at it: build, `pnpm preview`, and take
screenshots with Playwright of the pages it touches, at desktop and phone
widths, in the light and dark themes, with no console errors.

## Static generation

- Every page is prerendered (`vite.config.ts`: the listed pages, and every
  page they link to). `failOnError` is on: a page that throws fails the
  build. Do not add server functions, API routes or anything that needs a
  server at runtime; a `server.handlers` route is allowed only when the
  build prerenders it to a file, as the feed and sitemap are.
- Addresses end with a slash (`trailingSlash: 'always'`): each page is a
  folder's `index.html` on GitHub Pages. Link with `<Link to="/$slug/">`.
- Article bodies are separate chunks; the route's loader preloads the body
  so the prerendered HTML has the whole article. Keep build-only code (the
  zod schema, Node APIs) out of what the client imports: `package.json`
  declares the modules free of side effects so unused imports drop out.

## Articles

Frontmatter, checked by `src/lib/schema.ts` at build and in `pnpm dev`:

| Field         | Required | Notes                                                               |
| ------------- | -------- | ------------------------------------------------------------------- |
| `title`       | yes      | At most 120 characters.                                             |
| `description` | yes      | 50–220 characters: listings, search results and social cards.       |
| `date`        | yes      | Publication date, `YYYY-MM-DD`.                                     |
| `updated`     | no       | Last substantial change, not before `date`.                         |
| `authors`     | yes      | IDs from `src/lib/authors.ts`.                                      |
| `category`    | yes      | One ID from `src/lib/categories.ts`.                                |
| `tags`        | no       | Up to 8 names; their URLs are derived (`Real-time` → `real-time`).  |
| `cover`       | no       | `{ src: ./cover.webp, alt: … }`, an image beside the article, 16:9. |
| `image`       | no       | The social card (PNG/JPEG/WebP, 1200×630); default: a raster cover. |
| `featured`    | no       | The newest featured article leads the home page.                    |
| `placeholder` | no       | Marks a Lorem ipsum fixture (see below).                            |

The slug, draft status and reading time are derived: never write them in
frontmatter. Order, categories, tags, neighbours and related articles come
from the metadata. Slugs are lowercase words joined by hyphens, never one
the site uses itself (`category`, `tag`, `404`…), and never change once
published.

Authors are real people, or the organization, added to
`src/lib/authors.ts` with their consent. Images are files in the article's
folder, referenced with `./`, with alt text that says what they show; use
`<Figure caption="…">![alt](./file.svg)</Figure>` for a captioned
illustration. Interactive components (audio demos, DSP visualizations, the
Soundor web runtime) go in their own files, registered in
`src/components/mdx.tsx`, and must keep the article readable without
JavaScript.

## Drafts and placeholders

- A draft lives in `content/drafts/`. Publishing it is moving its folder
  to `content/posts/` and setting `date`.
- The `placeholder-*` articles are Lorem ipsum fixtures for testing the
  layout. They have `placeholder: true`: always `noindex`, never in the
  sitemap, feed or structured data. Delete each folder when real articles
  replace it; the build refuses to launch while any remains.
- Never write or publish editorial content (articles, tutorials,
  announcements, technical claims, author bios) unless the user provides or
  explicitly asks for it, and never present a placeholder or unverified
  content as a real article. Technical statements in an article must be
  checked against their sources (Soundor's repositories at `main`, the
  standards and references they cite).

## Launching

`launched` in `src/site.ts` is `false` until the blog opens. Before launch
every page is `noindex`, the sitemap is empty, robots.txt names no sitemap,
and no page carries analytics; `scripts/check-site.ts` enforces it. To
launch, in one pull request a maintainer approves:

1. Delete every `content/posts/placeholder-*` folder and the drafts that are
   fixtures, and remove `placeholder` from `src/lib/authors.ts`.
2. Have at least one real article in `content/posts/`.
3. Set `launched = true`. The build then fails while a placeholder remains.
4. After the deploy, check `https://blog.soundor.dev/sitemap.xml`,
   `/robots.txt`, a page's `<meta name="robots">` (gone) and Umami's
   dashboard, then submit the sitemap in Google Search Console and Bing
   Webmaster Tools.

## Analytics

Umami's tracker is in the pages only in a production build after launch,
with `UMAMI_WEBSITE_ID`, the organization's Actions variable (never
hardcoded or copied into the repository), which `website.yml` passes and,
after launch, requires (`plugins/analytics.ts`,
`src/components/analytics.tsx`). It counts page views and GitHub link
clicks (`github_click`) on blog.soundor.dev only. Add no other analytics,
tracking, error reporting or monitoring. The privacy policy and brand
guidelines are soundor.dev's; link them.

## Design

An engineering publication within the Soundor family: Fumadocs' neutral
theme, the Soundor Blog logo and header, the footer of the other Soundor sites.
Content first, restrained: no gradients, glass, decorative animation or
marketing hero. The orange accent (`text-brand`) only marks categories.
Keep text at WCAG AA contrast in both themes, every control reachable and
visibly focused by keyboard, and motion off under `prefers-reduced-motion`.
Reuse Fumadocs' components before writing new ones.

## Licensing

The code and code examples are MIT; the articles' text and illustrations are
CC BY-NC-ND 4.0 (`LICENSING.md`, `content/LICENSE.md`). Do not move
editorial content out of `content/` or code into it. Keep third-party
notices when adapting code. Use the existing [brand assets](assets/brand/README.md)
without modifying the logos or making new ones.

## Rules

- Follow the organization's standards in
  [`soundor/.github`](https://github.com/soundor/.github/tree/main/standards):
  documentation, tooling, CI, security. Reuse what other Soundor
  repositories do; `soundor/skills` is the reference for this site's stack.
- pnpm only, through Corepack. Exact dependency versions, the
  `packageManager` hash, the Node version in `.nvmrc`, and full commit SHAs
  with a version comment for every action. Commit `pnpm-lock.yaml` with any
  dependency change.
- Oxfmt and Oxlint; no Prettier, ESLint or Markdownlint.
- Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `ci:`).
- Change only this repository; repository settings, DNS and organization
  variables are changed by a maintainer.
