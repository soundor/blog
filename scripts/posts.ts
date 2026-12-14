/**
 * The articles as files, for the build's configuration and its checks:
 * `content/posts/<slug>/index.mdx` (published) and
 * `content/drafts/<slug>/index.mdx` (drafts). The site itself reads them
 * through Fumadocs MDX, which validates them (src/lib/schema.ts).
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface PostFile {
  readonly slug: string;
  readonly draft: boolean;
}

const content = new URL('../content/', import.meta.url).pathname;

function articlesIn(directory: string, draft: boolean): PostFile[] {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory())
    .filter((entry) => existsSync(join(directory, entry.name, 'index.mdx')))
    .map((entry) => ({ slug: entry.name, draft }));
}

/** Every article and draft under `root` (`content/`), by slug. */
export function listPosts(root = content): PostFile[] {
  return [
    ...articlesIn(join(root, 'posts'), false),
    ...articlesIn(join(root, 'drafts'), true),
  ].toSorted((a, b) => a.slug.localeCompare(b.slug));
}
