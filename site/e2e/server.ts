/**
 * Serves two builds the way Vercel does, with the headers and redirects of vercel.json: the
 * production site, and the same site with the styleguide. The browser tests use it instead of
 * `astro preview`, which does not work with the Vercel adapter.
 *
 * node e2e/server.ts <port of the site> <port of the styleguide>
 */
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { Readable } from 'node:stream';
import { brotliCompressSync } from 'node:zlib';
import vercel from '../vercel.json' with { type: 'json' };

const [port = '4329', styleguidePort = '4330'] = process.argv.slice(2);

/** The function that Vercel runs for the endpoints, exactly as the build made it. */
const bundle = new URL('../.vercel/output/_functions/entry.mjs', import.meta.url).href;
const { default: endpoints } = (await import(bundle)) as {
  default: { fetch: (request: Request) => Promise<Response> };
};

function toRequest(request: IncomingMessage): Request {
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  return new Request(new URL(request.url ?? '/', `http://${request.headers.host}`), {
    method: request.method ?? 'GET',
    headers: Object.entries(request.headers).map(([name, value]) => [name, String(value)]),
    ...(hasBody && { body: Readable.toWeb(request) as ReadableStream, duplex: 'half' }),
  });
}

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

async function findFile(folder: string, path: string) {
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

function serve(folder: string) {
  // Each file is compressed once. Doing it for every request would slow the tests down.
  const compressed = new Map<string, Buffer>();

  return createServer((request, response) => {
    void (async () => {
      const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
      if (path !== '/' && path.endsWith('/')) {
        response.writeHead(308, { Location: path.replace(/\/+$/, '') }).end();
        return;
      }

      for (const { source, headers } of vercel.headers) {
        if (!new RegExp(`^${source}$`).test(path)) continue;
        for (const { key, value } of headers) response.setHeader(key, value);
      }
      if (path.startsWith('/api/') || path === '/_image') {
        const answer = await endpoints.fetch(toRequest(request));
        response.writeHead(answer.status, Object.fromEntries(answer.headers));
        response.end(Buffer.from(await answer.arrayBuffer()));
        return;
      }

      const { status, file, body } = await findFile(folder, path);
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
  });
}

serve('dist-styleguide/client').listen(Number(styleguidePort));
// Last, because the tests start as soon as this port answers.
serve('dist/client').listen(Number(port));
