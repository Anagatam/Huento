import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');

export function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function loadCatalog(name) {
  const safeName = String(name).replace(/[^a-z0-9-]/gi, '');
  const full = path.join(DATA_DIR, `${safeName}.json`);
  if (!fs.existsSync(full)) throw new Error(`Catalog not found: ${safeName}.json`);
  return loadJson(full);
}

/**
 * Symlink-safe atomic file write.
 * Walks created/existing segments from the deepest existing anchor inside cwd or explicit base,
 * refuses symbolic links in the target segment chain, and writes via temp file + rename.
 */
export function writeFileSafe(targetPath, content) {
  return writeBufferSafe(targetPath, Buffer.from(String(content), 'utf8'));
}

export function writeBufferSafe(targetPath, buffer) {
  const resolved = path.resolve(targetPath);
  const dir = path.dirname(resolved);
  ensureDirSafe(dir);

  if (fs.existsSync(resolved)) {
    const stat = fs.lstatSync(resolved);
    if (stat.isSymbolicLink()) {
      throw new Error(`Refusing to write through symbolic link: ${resolved}`);
    }
    if (stat.isDirectory()) {
      throw new Error(`Target path is a directory: ${resolved}`);
    }
  }

  const tmp = path.join(dir, `.${path.basename(resolved)}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`);
  const fd = fs.openSync(tmp, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL, 0o644);
  try {
    fs.writeFileSync(fd, buffer);
  } finally {
    fs.closeSync(fd);
  }
  try {
    fs.renameSync(tmp, resolved);
  } catch (err) {
    try { fs.unlinkSync(tmp); } catch { /* ignore cleanup errors */ }
    throw err;
  }
  return resolved;
}

function ensureDirSafe(dirPath) {
  const abs = path.resolve(dirPath);
  // Find deepest existing ancestor so OS symlinks above it (e.g. /var -> /private/var on macOS) are tolerated
  // while symlinks created inside the project subtree are strictly rejected.
  const missing = [];
  let cursor = abs;
  while (!fs.existsSync(cursor)) {
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    missing.unshift(path.basename(cursor));
    cursor = parent;
  }
  // Verify the target dir itself isn't a symlink if it already exists
  if (missing.length === 0) {
    const st = fs.lstatSync(abs);
    if (st.isSymbolicLink()) {
      throw new Error(`Refusing to write inside symbolic link directory: ${abs}`);
    }
    if (!st.isDirectory()) {
      throw new Error(`Path exists and is not a directory: ${abs}`);
    }
    return;
  }
  let cur = cursor;
  for (const part of missing) {
    cur = path.join(cur, part);
    if (fs.existsSync(cur)) {
      const st = fs.lstatSync(cur);
      if (st.isSymbolicLink()) {
        throw new Error(`Refusing to traverse symbolic link: ${cur}`);
      }
      if (!st.isDirectory()) {
        throw new Error(`Not a directory: ${cur}`);
      }
    } else {
      fs.mkdirSync(cur, { mode: 0o755 });
    }
  }
}

export function normalizeOrigin(raw) {
  const s = String(raw || '').trim();
  const parsed = new URL(s);
  if (!/^https?:$/.test(parsed.protocol)) {
    throw new Error(`Origin must be http or https: ${s}`);
  }
  if (parsed.username || parsed.password) {
    throw new Error('Origin must not include credentials.');
  }
  return parsed.origin;
}

export function isLoopbackHost(hostname) {
  const h = String(hostname || '').toLowerCase();
  return h === '127.0.0.1' || h === 'localhost' || h === '::1' || h === '[::1]';
}

export async function safeFetchText(rawUrl, { timeoutMs = 15000, maxBytes = 4 * 1024 * 1024, allowPublic = false } = {}) {
  let current = new URL(rawUrl);
  for (let hop = 0; hop <= 4; hop++) {
    const loopback = isLoopbackHost(current.hostname);
    if (!loopback) {
      if (!allowPublic) {
        throw new Error(`Blocked non-loopback fetch (pass --allow-remote to permit HTTPS fetch): ${current.origin}`);
      }
      if (current.protocol !== 'https:') {
        throw new Error(`Remote fetches must use HTTPS: ${current.href}`);
      }
    } else if (!/^https?:$/.test(current.protocol)) {
      throw new Error(`Unsupported protocol: ${current.protocol}`);
    }

    const res = await fetch(current.href, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': 'Colopha/1.0 (+https://github.com/colopha/colopha)',
        Accept: 'text/html,text/plain,application/xml;q=0.9,*/*;q=0.5'
      }
    });

    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      current = new URL(res.headers.get('location'), current.href);
      try { await res.body?.cancel(); } catch { /* drained */ }
      continue;
    }

    const contentLength = Number(res.headers.get('content-length') || 0);
    if (contentLength > maxBytes) {
      try { await res.body?.cancel(); } catch { /* drained */ }
      throw new Error(`Response exceeded max size of ${maxBytes} bytes`);
    }

    const chunks = [];
    let total = 0;
    if (res.body) {
      for await (const chunk of res.body) {
        total += chunk.byteLength;
        if (total > maxBytes) {
          throw new Error(`Response stream exceeded max size of ${maxBytes} bytes`);
        }
        chunks.push(chunk);
      }
    }
    return {
      url: current.href,
      status: res.status,
      contentType: res.headers.get('content-type') || '',
      xRobotsTag: res.headers.get('x-robots-tag') || '',
      body: Buffer.concat(chunks).toString('utf8')
    };
  }
  throw new Error(`Too many redirects fetching ${rawUrl}`);
}

export function parseArgs(argv) {
  const flags = {};
  const positionals = [];
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--') {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else if (token === '-h') {
      flags.help = true;
    } else {
      positionals.push(token);
    }
  }
  return { flags, positionals };
}

export function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function csvList(val) {
  if (!val || val === true) return [];
  return String(val)
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

export function isPathInside(child, parent) {
  const rel = path.relative(path.resolve(parent), path.resolve(child));
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}
