import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const root = path.resolve('dist');
const port = process.env.PORT || 4173;
http.createServer(async (q, s) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root)) { s.writeHead(403).end(); return; }
  try {
    const b = await readFile(f);
    const live = /(version|announcements)\.json$|sw\.js$/.test(p);
    s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': live ? 'no-store, no-cache, must-revalidate' : p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' }).end(b);
  } catch { s.writeHead(404).end('404'); }
}).listen(port, () => console.log(`http://localhost:${port}`));
