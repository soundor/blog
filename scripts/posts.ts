/**
 * The articles as files, for the build's configuration and its checks:
 * `content/posts/<slug>/index.mdx` (published) and
 * `content/drafts/<slug>/index.mdx` (drafts), with the placeholder flag of
 * each. The site itself reads them through Fumadocs MDX, which validates
 * them (src/lib/schema.ts).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface PostFile {
  readonly slug: string;
  readonly draft: boolean;
  readonly placeholder: boolean;
}

const content = new URL('../content/', import.meta.url).pathname;

/** The value of a top-level `key: true|false` in YAML frontmatter. */
export function flag(source: string, key: string): boolean {
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(source)?.[1] ?? '';
  return new RegExp(`^${key}:\\s*true\\s*(?:#.*)?$`, 'm').test(frontmatter);
}

function articlesIn(directory: string, draft: boolean): PostFile[] {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      let source: string;
      try {
        source = readFileSync(join(directory, entry.name, 'index.mdx'), 'utf8');
      } catch {
        return [];
      }
      return [
        { slug: entry.name, draft, placeholder: flag(source, 'placeholder') },
      ];
    });
}

/** Every article and draft under `root` (`content/`), by slug. */
export function listPosts(root = content): PostFile[] {
  return [
    ...articlesIn(join(root, 'posts'), false),
    ...articlesIn(join(root, 'drafts'), true),
  ].toSorted((a, b) => a.slug.localeCompare(b.slug));
}
