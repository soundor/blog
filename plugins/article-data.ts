import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import type { Plugin } from 'vite';

/** Functions of an article's text, by field (src/lib/derived.ts). */
export type Fields = Readonly<Record<string, (source: string) => unknown>>;

/** The data of each article, by slug. */
export type ArticleData = Record<string, Record<string, unknown>>;

const id = 'virtual:article-data';
const resolvedId = `\0${id}`;

/** The data `fields` derive from `source`. */
export function derive(
  fields: Fields,
  source: string,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([field, of]) => [field, of(source)]),
  );
}

/**
 * The data of every article in `content` (`posts/<slug>/index.mdx`), and of
 * every draft (`drafts/<slug>/index.mdx`) when `drafts` is set, by slug.
 */
export function collect(
  content: string,
  fields: Fields,
  drafts: boolean,
): ArticleData {
  const data: ArticleData = {};
  for (const folder of drafts ? ['posts', 'drafts'] : ['posts']) {
    let slugs: string[];
    try {
      slugs = readdirSync(join(content, folder));
    } catch {
      continue;
    }
    for (const slug of slugs.toSorted()) {
      let source: string;
      try {
        source = readFileSync(join(content, folder, slug, 'index.mdx'), 'utf8');
      } catch {
        continue;
      }
      data[slug] = derive(fields, source);
    }
  }
  return data;
}

/** Whether `file` is an article's or a draft's `index.mdx` in `content`. */
export function isArticle(content: string, file: string): boolean {
  const parts = relative(content, file).split(sep);
  return (
    parts.length === 3 &&
    (parts[0] === 'posts' || parts[0] === 'drafts') &&
    parts[2] === 'index.mdx'
  );
}

/**
 * `virtual:article-data`: what `fields` derive from each article's text, by
 * slug, counted when Vite builds the site. Fumadocs MDX 16 gives a
 * collection's schema only the file's path, and an async collection's
 * listings only the frontmatter, so derived data is computed here, and the
 * pages get the values, never the text. Under `vite dev` it has the drafts
 * too, and follows the files: when an article is added, changed or removed
 * and its data changes, the module joins the update Vite makes for the
 * file, so the page reloads once, with both.
 */
export function articleData(fields: Fields): Plugin {
  let content = '';
  let drafts = false;
  /** The data each environment has loaded, as JSON, by its name. */
  const loaded = new Map<string, string>();
  return {
    name: 'soundor:article-data',
    configResolved(config) {
      content = join(config.root, 'content');
      drafts = config.command === 'serve';
    },
    resolveId: (source) => (source === id ? resolvedId : undefined),
    load(module) {
      if (module !== resolvedId) {
        return;
      }
      const data = JSON.stringify(collect(content, fields, drafts));
      loaded.set(this.environment.name, data);
      return `export default ${data};`;
    },
    hotUpdate({ file, modules }) {
      if (!isArticle(content, file)) {
        return;
      }
      const module = this.environment.moduleGraph.getModuleById(resolvedId);
      // Most edits keep the data as it was: they change nothing here.
      if (
        !module ||
        loaded.get(this.environment.name) ===
          JSON.stringify(collect(content, fields, drafts))
      ) {
        return;
      }
      return [...modules, module];
    },
  };
}
