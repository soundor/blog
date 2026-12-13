/**
 * Builds every example's web runtime into public/examples/<name>/, which the
 * site serves (pnpm dev) and copies into its build (pnpm build). The output
 * is generated, not committed: run this before either. Articles link to each
 * example's source on GitHub.
 */
import { execFileSync } from 'node:child_process';
import { glob, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';

function pnpm(cwd: string, ...args: string[]) {
  execFileSync('pnpm', args, { cwd, stdio: 'inherit' });
}

for await (const config of glob('examples/*/soundor.config.ts')) {
  const project = dirname(config);
  const name = basename(project);
  pnpm(project, 'install', '--frozen-lockfile');
  // soundor empties the output folder before it writes the host.
  const out = resolve('public/examples', name);
  pnpm(project, 'exec', 'soundor', 'build', 'web', `--out=${out}`);

  // The host is a player the articles embed, not a page of the site.
  const host = join(out, 'index.html');
  const html = await readFile(host, 'utf8');
  await writeFile(
    host,
    html.replace('<head>', '<head><meta name="robots" content="noindex"/>'),
  );
}
