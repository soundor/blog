/**
 * Serves the built site (`dist/client`) as GitHub Pages does: a file, or a
 * folder's index.html (an address without its slash redirected to it),
 * 404.html with status 404 for anything else, and text compressed with gzip. To look at a build the way it
 * will be deployed, and for the browser checks.
 *
 *   node scripts/serve.ts [port]
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { createGzip } from 'node:zlib';

const root = new URL('../dist/client/', import.meta.url).pathname;
const port = Number(process.argv[2] ?? 4173);

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

/** The file under `root` a request path is served from, if any. */
export function fileFor(base: string, pathname: string): string | undefined {
  const top = normalize(base).replace(/[\\/]$/, '');
  const path = normalize(join(top, decodeURIComponent(pathname)));
  if (path !== top && !path.startsWith(top + sep)) return undefined;
  if (existsSync(path) && statSync(path).isFile()) return path;
  const index = join(path, 'index.html');
  return existsSync(index) ? index : undefined;
}

if (import.meta.main) {
  createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', 'http://localhost');
    const file = fileFor(root, pathname);
    if (file === undefined) {
      response.writeHead(404, { 'content-type': types['.html'] });
      createReadStream(join(root, '404.html')).pipe(response);
      return;
    }
    // A folder without its slash, as GitHub Pages redirects it; a request
    // for its index.html by name is served as it is.
    if (
      file.endsWith(`${sep}index.html`) &&
      !pathname.endsWith('/') &&
      !pathname.endsWith('/index.html')
    ) {
      response.writeHead(301, { location: `${pathname}/` }).end();
      return;
    }
    const type = types[extname(file)] ?? 'application/octet-stream';
    const gzip =
      /^(?:text\/|application\/(?:json|xml)|image\/svg)/.test(type) &&
      /\bgzip\b/.test(String(request.headers['accept-encoding']));
    response.writeHead(200, {
      'content-type': type,
      ...(gzip ? { 'content-encoding': 'gzip', vary: 'accept-encoding' } : {}),
    });
    const stream = createReadStream(file);
    (gzip ? stream.pipe(createGzip()) : stream).pipe(response);
  }).listen(port, () => {
    console.log(`Serving dist/client on http://localhost:${port}/`);
  });
}
