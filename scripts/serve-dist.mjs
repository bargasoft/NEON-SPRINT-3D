import { createReadStream, existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultRoot = fileURLToPath(new URL('../dist/', import.meta.url));
const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.ico', 'image/x-icon'],
]);

function resolveRequest(url, root, host, port) {
  const pathname = decodeURIComponent(new URL(url, `http://${host}:${port}`).pathname);
  const relativePath = pathname.replace(/^\/+/, '') || 'index.html';
  const safePath = normalize(relativePath).replace(/^(\.\.[/\\])+/, '');
  const filePath = join(root, safePath);
  return existsSync(filePath) ? filePath : join(root, 'index.html');
}

export function createStaticServer(options = {}) {
  const root = options.root ?? defaultRoot;
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? 5173;

  return createServer(async (request, response) => {
    try {
      const filePath = resolveRequest(request.url ?? '/', root, host, port);
      const info = await stat(filePath);
      if (!info.isFile()) {
        response.writeHead(404);
        response.end('Not found');
        return;
      }
      response.writeHead(200, {
        'content-type': mimeTypes.get(extname(filePath)) ?? 'application/octet-stream',
        'content-length': info.size,
        'cache-control': 'no-store',
      });
      createReadStream(filePath).pipe(response);
    } catch {
      response.writeHead(500);
      response.end('Server error');
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || process.argv[2] || 5173);
  const host = process.env.HOST || '127.0.0.1';
  const server = createStaticServer({ host, port });
  server.listen(port, host, () => {
    console.log(`Neon Sprint 3D running at http://${host}:${port}`);
  });
}
