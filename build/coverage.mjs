#!/usr/bin/env node
/**
 * Zero-dependency V8 -> LCOV coverage generator for Huento (Node 22+).
 * Runs the test suite under NODE_V8_COVERAGE and emits coverage/lcov.info
 * for Codecov and local inspection without adding any npm dependencies.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'coverage');
const OUT_FILE = path.join(OUT_DIR, 'lcov.info');
const V8_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'huento-v8cov-'));

const INCLUDE_PREFIXES = ['cli/', 'mcp/', 'build/'];

function lineOffsets(src) {
  const offs = [0];
  for (let i = 0; i < src.length; i++) {
    if (src.charCodeAt(i) === 10) offs.push(i + 1);
  }
  return offs;
}

function offsetToLine(offs, offset) {
  let lo = 0;
  let hi = offs.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (offs[mid] <= offset) lo = mid + 1;
    else hi = mid - 1;
  }
  return Math.max(1, hi + 1);
}

try {
  const env = { ...process.env, NODE_V8_COVERAGE: V8_DIR };
  for (const testFile of ['tests/run.mjs', 'tests/live.mjs', 'tests/security.mjs']) {
    execFileSync(process.execPath, [path.join(ROOT, testFile)], {
      cwd: ROOT,
      env,
      stdio: 'inherit'
    });
  }

  // Merge V8 coverage entries across all spawned processes
  const fileLineHits = new Map();
  const covFiles = fs.readdirSync(V8_DIR).filter((f) => f.endsWith('.json'));

  for (const f of covFiles) {
    const data = JSON.parse(fs.readFileSync(path.join(V8_DIR, f), 'utf8'));
    for (const entry of data.result || []) {
      if (!entry.url || !entry.url.startsWith('file://')) continue;
      const absPath = fileURLToPath(entry.url);
      if (!absPath.startsWith(ROOT + path.sep)) continue;
      const rel = path.relative(ROOT, absPath).split(path.sep).join('/');
      if (!INCLUDE_PREFIXES.some((p) => rel.startsWith(p))) continue;
      if (rel === 'build/coverage.mjs') continue;
      if (!fs.existsSync(absPath)) continue;

      const src = fs.readFileSync(absPath, 'utf8');
      const offs = lineOffsets(src);
      const lines = src.split('\n');

      let map = fileLineHits.get(rel);
      if (!map) {
        map = new Map();
        fileLineHits.set(rel, map);
      }

      // Compute per-line minimum count from nested V8 ranges (inner overrides outer)
      const localHits = new Map();
      for (const fn of entry.functions || []) {
        const ranges = [...(fn.ranges || [])].sort(
          (a, b) => (b.endOffset - b.startOffset) - (a.endOffset - a.startOffset)
        );
        for (const r of ranges) {
          const startLine = offsetToLine(offs, r.startOffset);
          const endLine = offsetToLine(offs, Math.max(r.startOffset, r.endOffset - 1));
          for (let ln = startLine; ln <= endLine; ln++) {
            const text = (lines[ln - 1] || '').trim();
            if (!text || text.startsWith('//') || text.startsWith('/*') || text.startsWith('*') || text === '*/' || text === '{' || text === '}' || text === '};' || text === ');') {
              continue;
            }
            localHits.set(ln, r.count);
          }
        }
      }

      for (const [ln, cnt] of localHits.entries()) {
        map.set(ln, (map.get(ln) || 0) + cnt);
      }
    }
  }

  let lcov = '';
  let totalFound = 0;
  let totalHit = 0;

  for (const rel of [...fileLineHits.keys()].sort()) {
    const map = fileLineHits.get(rel);
    const sortedLines = [...map.keys()].sort((a, b) => a - b);
    let lf = 0;
    let lh = 0;
    lcov += `TN:\nSF:${rel}\n`;
    for (const ln of sortedLines) {
      const cnt = map.get(ln);
      lcov += `DA:${ln},${cnt}\n`;
      lf++;
      if (cnt > 0) lh++;
    }
    lcov += `LF:${lf}\nLH:${lh}\nend_of_record\n`;
    totalFound += lf;
    totalHit += lh;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, lcov, 'utf8');
  const pct = totalFound ? ((totalHit / totalFound) * 100).toFixed(1) : '0.0';
  console.log(`\nCoverage written to coverage/lcov.info (${totalHit}/${totalFound} lines = ${pct}%)`);
} finally {
  fs.rmSync(V8_DIR, { recursive: true, force: true });
}
