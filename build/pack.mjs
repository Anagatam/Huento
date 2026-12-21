#!/usr/bin/env node
/**
 * Build a clean, portable Huento release archive (.huento/huento-<version>.zip)
 * plus SHA256SUMS.txt using zero external npm dependencies (system zip or node).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR, writeFileSafe } from '../cli/lib/safety.mjs';

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
const outDir = path.join(ROOT_DIR, '.huento-release');
fs.mkdirSync(outDir, { recursive: true });

const zipName = `huento-${pkg.version}.zip`;
const zipPath = path.join(outDir, zipName);
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

const include = [
  'SKILL.md',
  'AGENTS.md',
  'LICENSE',
  'README.md',
  'SECURITY.md',
  'CONTRIBUTING.md',
  'CHANGELOG.md',
  'CODE_OF_CONDUCT.md',
  'huento.manifest.json',
  'package.json',
  'install.sh',
  'cli',
  'mcp',
  'data',
  'modules',
  'recipes',
  'assets',
  'build',
  '.claude-plugin',
  '.codex-plugin',
  '.agents',
  '.cursor',
  'gemini-extension.json',
  'mcp.example.json'
];

execFileSync('zip', ['-r', '-q', zipPath, ...include], { cwd: ROOT_DIR, stdio: 'inherit' });
const bytes = fs.readFileSync(zipPath);
const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
writeFileSafe(path.join(outDir, 'SHA256SUMS.txt'), `${sha256}  ${zipName}\n`);

console.log(JSON.stringify({
  archive: zipPath,
  bytes: bytes.length,
  kb: Number((bytes.length / 1024).toFixed(1)),
  sha256
}, null, 2));
