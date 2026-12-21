/**
 * Hardened 127.0.0.1 static file server for headless browser auditing.
 * - Ephemeral port on 127.0.0.1 only
 * - GET/HEAD only, Host header validation
 * - Realpath root containment check & O_NOFOLLOW protection
 * - Blocks hidden dotfiles/directories (.env, .git, .ssh)
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wasm': 'application/wasm'
};

const ALLOWED_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

function isInside(child, parent) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function hasHiddenSegment(relPath) {
  return relPath.split(path.sep).some((seg) => seg.startsWith('.') && seg !== '.well-known' && seg !== '');
}

export async function startStaticServer(rootDir, { spaFallback = false } = {}) {
  const realRoot = fs.realpathSync(path.resolve(rootDir));

  const server = http.createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain' });
      res.end('Method Not Allowed');
      return;
    }

    const hostHeader = String(req.headers.host || '').split(':')[0].toLowerCase();
    if (hostHeader && !ALLOWED_HOSTS.has(hostHeader)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Forbidden Host');
      return;
    }

    let decodedPath;
    try {
      const rawUrl = new URL(req.url || '/', 'http://127.0.0.1');
      decodedPath = decodeURIComponent(rawUrl.pathname);
    } catch {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    const rel = path.normalize(decodedPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
    if (hasHiddenSegment(rel)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    let candidate = path.resolve(realRoot, rel || 'index.html');
    if (fs.existsSync(candidate) && fs.lstatSync(candidate).isDirectory()) {
      candidate = path.join(candidate, 'index.html');
    } else if (!fs.existsSync(candidate) && spaFallback && !path.extname(rel)) {
      candidate = path.join(realRoot, 'index.html');
    }

    if (!fs.existsSync(candidate)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    let realCandidate;
    try {
      realCandidate = fs.realpathSync(candidate);
    } catch {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    if (!isInside(realCandidate, realRoot)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const openFlags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0);
    let fd;
    try {
      fd = fs.openSync(realCandidate, openFlags);
      const st = fs.fstatSync(fd);
      if (!st.isFile()) {
        fs.closeSync(fd);
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(realCandidate).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Content-Length': st.size,
        'Cache-Control': 'no-store'
      });
      if (req.method === 'HEAD') {
        fs.closeSync(fd);
        res.end();
        return;
      }
      const stream = fs.createReadStream(null, { fd, autoClose: true });
      stream.on('error', () => {
        if (!res.headersSent) res.writeHead(500);
        res.end();
      });
      stream.pipe(res);
    } catch {
      if (fd !== undefined) try { fs.closeSync(fd); } catch { /* ignore */ }
      res.writeHead(404);
      res.end('Not Found');
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const addr = server.address();
  const origin = `http://127.0.0.1:${addr.port}`;

  return {
    origin,
    port: addr.port,
    close: () => new Promise((resolve) => server.close(() => resolve()))
  };
}
