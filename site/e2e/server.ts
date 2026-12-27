/**
 * Serves a build the way Vercel does, with the headers and redirects of vercel.json. The browser
 * tests use it instead of `astro preview`, which knows nothing about that file and does not cache.
 *
 * node e2e/server.ts <folder> <port>
 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import vercel from '../vercel.json' with { type: 'json' };

const [folder = 'dist', port = '4329'] = process.argv.slice(2);

const contentTypes: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};
const compressible = /text|javascript|svg|xml/;

/** Each file is compressed once. Doing it for every request would slow the tests down. */
const compressed = new Map<string, Buffer>();

async function findFile(path: string) {
  // A path that climbs out of the folder is normalised to one inside it.
  const inside = normalize(`/${path}`);
  for (const file of extname(inside) ? [inside] : [join(inside, 'index.html')]) {
    try {
      return { status: 200, file, body: await readFile(join(folder, file)) };
    } catch {
      // Not there, so the 404 page answers.
    }
  }
  return { status: 404, file: '/404.html', body: await readFile(join(folder, '404.html')) };
}

createServer((request, response) => {
  void (async () => {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    if (path !== '/' && path.endsWith('/')) {
      response.writeHead(308, { Location: path.replace(/\/+$/, '') }).end();
      return;
    }

    const { status, file, body } = await findFile(path);
    const type = contentTypes[extname(file)] ?? 'application/octet-stream';
    response.statusCode = status;
    response.setHeader('Content-Type', type);
    // Vercel does this for files with a hash in their name.
    response.setHeader(
      'Cache-Control',
      file.startsWith('/_astro/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=0, must-revalidate',
    );
    for (const { source, headers } of vercel.headers) {
      if (!new RegExp(`^${source}$`).test(path)) continue;
      for (const { key, value } of headers) response.setHeader(key, value);
    }

    if (compressible.test(type) && request.headers['accept-encoding']?.includes('br')) {
      response.setHeader('Content-Encoding', 'br');
      const smaller = compressed.get(file) ?? brotliCompressSync(body);
      compressed.set(file, smaller);
      response.end(smaller);
    } else {
      response.end(body);
    }
  })().catch(() => {
    response.writeHead(400).end();
  });
}).listen(Number(port));
