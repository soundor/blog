<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/soundor-blog-logo-on-dark.svg">
  <img alt="Soundor Blog" src="assets/brand/soundor-blog-logo.svg" height="64">
</picture>

**Soundor Blog**: technical articles on audio plugin development, DSP, and
modern audio engineering, from the [Soundor](https://soundor.dev) project.

[Website](https://blog.soundor.dev) · [RSS](https://blog.soundor.dev/rss.xml) · [Soundor documentation](https://soundor.dev/docs)

[![Verify](https://github.com/soundor/blog/actions/workflows/verify.yml/badge.svg)](https://github.com/soundor/blog/actions/workflows/verify.yml)

> [!NOTE]
> The blog has not launched: the site is a preview whose articles are Lorem
> ipsum placeholders, and search engines are asked not to index it.

## Features

- **An editorial site.** A home page that leads with a featured article,
  category pages, tags, and article pages with a table of contents,
  related articles and links to the newer and older ones.
- **Written in MDX.** Code blocks with titles and copying, tables, callouts,
  figures, math (KaTeX), footnotes, and React components for what prose
  cannot show.
- **Static.** Every page is prerendered to HTML and served by GitHub Pages;
  there is no server.
- **Ready for search, when it launches.** Canonical URLs, Open Graph, a
  sitemap, an RSS feed and `BlogPosting` structured data, all from each
  article's metadata.

## Development

Use Node.js 24 (exact version in [`.nvmrc`](.nvmrc)) with Corepack, which
provides the pnpm version pinned in [`package.json`](package.json).

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm build:examples # build the examples' players, before dev and build
pnpm dev            # the site with live reload, drafts included
pnpm build          # prerender to dist/client, then check the output
pnpm preview        # serve dist/client as GitHub Pages does
pnpm check          # format, lint, tests, build and types: what CI runs
```

Articles are `content/posts/<slug>/index.mdx`, with their images beside
them; [AGENTS.md](AGENTS.md) describes their metadata, drafts, placeholders
and how the site launches.

### Examples

Each folder in `examples/` is a complete Soundor plugin project. Its
`soundor.config.ts` lists the VST3 runtime and the web runtime, which plays
the preview an article embeds, with the input in `web/`; both use the same
`src/` editor and `lib/` audio code.

`pnpm build:examples` installs each example's pinned dependencies and builds
its web runtime into `public/examples/<name>/`, which `pnpm dev` serves and
`pnpm build` copies into the site. That folder is generated, not committed:
build the examples before the site, and again after changing one. It needs
stable Rust with `rustup target add wasm32-unknown-unknown`. Until it has run,
an article's player says that the example isn't built, and `pnpm build`
fails its check.

To test the native plugin, run `pnpm install`, `pnpm test:rust` and
`pnpm build` inside the example's folder. Articles link directly to the
example's folder on GitHub.

## Contributing

Bug reports and ideas for the site are welcome as
[issues](https://github.com/soundor/blog/issues). Open one to discuss a
change before a large pull request, and to propose an article before
writing it.

## License & Branding

The website's code and the code examples in its articles are
[MIT licensed](LICENSE). The articles' text and illustrations are licensed
under [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/),
not the MIT License. [LICENSING.md](LICENSING.md) says which licence covers
what.

The Soundor name and logos are covered by neither: the logo files in
[`assets/brand`](assets/brand) have their own
[notice](assets/brand/LICENSE.md). See [BRANDING.md](BRANDING.md) and the
[Soundor Brand Guidelines](https://soundor.dev/brand).
