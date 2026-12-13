import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const mimeTypes = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8' };

export function staticServer(directory) {
  const root = resolve(directory);
  return createServer(async (request,response) => {
    try {
      const url = new URL(request.url,'http://localhost');
      const file = resolve(root,'.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
      if (!file.startsWith(root + sep) || !mimeTypes[extname(file)]) throw new Error('Unknown file');
      const content = await readFile(file);
      response.writeHead(200,{
        'Content-Type':mimeTypes[extname(file)],
        'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src data: 'self'; base-uri 'none'; frame-ancestors 'none'"
      });
      response.end(content);
    } catch {
      if (!response.headersSent) response.writeHead(404);
      response.end('File unavailable');
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8080);
  staticServer(process.argv[2] ?? 'game').listen(port,'127.0.0.1',()=>console.log(`Play at http://127.0.0.1:${port}`));
}
