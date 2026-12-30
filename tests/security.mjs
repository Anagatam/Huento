#!/usr/bin/env node
/**
 * Static security & v2.0 tool verification suite (zero dependencies).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT_DIR } from '../cli/lib/safety.mjs';
import { compareReports } from '../cli/compare.mjs';
import { validateIndexNowPayload } from '../cli/indexnow.mjs';
import { buildSearchKit } from '../cli/search-kit.mjs';
import { loadCatalog } from '../cli/lib/safety.mjs';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL  ${name}\n      ${err.message}`);
    failed++;
  }
}

function walkMjs(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkMjs(full, out);
    else if (/\.mjs$/.test(e.name)) out.push(full);
  }
  return out;
}

const files = [
  ...walkMjs(path.join(ROOT_DIR, 'cli')),
  ...walkMjs(path.join(ROOT_DIR, 'mcp')),
  ...walkMjs(path.join(ROOT_DIR, 'build'))
];

test('no eval(), new Function(), or shell:true in Huento runtime code', () => {
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    const rel = path.relative(ROOT_DIR, f);
    assert.ok(!/(?<!\.)(?<!async\s)\beval\s*\(/.test(src), `eval() found in ${rel}`);
    assert.ok(!/\bnew\s+Function\s*\(/.test(src), `new Function() found in ${rel}`);
    assert.ok(!/\bshell\s*:\s*true\b/.test(src), `shell: true found in ${rel}`);
    assert.ok(!/--remote-debugging-port\b/.test(src), `TCP debug port flag found in ${rel}`);
  }
});

test('browser.mjs enforces --remote-debugging-pipe (never TCP port)', () => {
  const src = fs.readFileSync(path.join(ROOT_DIR, 'cli', 'lib', 'browser.mjs'), 'utf8');
  assert.ok(src.includes('--remote-debugging-pipe'));
});

test('serve.mjs enforces 127.0.0.1 bind, realpath containment, and O_NOFOLLOW', () => {
  const src = fs.readFileSync(path.join(ROOT_DIR, 'cli', 'lib', 'serve.mjs'), 'utf8');
  assert.ok(src.includes("'127.0.0.1'"));
  assert.ok(src.includes('realpathSync'));
  assert.ok(src.includes('O_NOFOLLOW'));
});

test('directions catalog holds 60 unique original archetypes across 8 families', () => {
  const dirs = loadCatalog('directions').directions;
  assert.equal(dirs.length, 60);
  const fams = new Set(dirs.map((d) => d.family));
  assert.equal(fams.size, 8);
  assert.equal(new Set(dirs.map((d) => d.id)).size, 60);
});

test('design-matrix catalog has unique IDs across every combinatorial axis', () => {
  const m = loadCatalog('design-matrix');
  for (const key of ['headerBanners', 'headers', 'buttonSystems', 'buttonShapes', 'buttonHovers', 'surfaceSystems', 'borderSystems', 'spacingRhythms', 'elevationSystems', 'radiusScales', 'motionProfiles', 'sectionTransitions', 'ambientEffects']) {
    assert.equal(new Set(m[key].map((x) => x.id)).size, m[key].length, `duplicate IDs in ${key}`);
  }
  for (const [role, list] of Object.entries(m.sectionRoles)) {
    assert.equal(new Set(list.map((x) => x.id)).size, list.length, `duplicate IDs in sectionRoles.${role}`);
  }
});

test('compareReports detects regressions and improvements accurately', () => {
  const before = { summary: { failures: 2, warnings: 1, lcpMs: 3200, cls: 0.2 }, issues: [{ view: 'desktop', code: 'broken-image' }, { view: 'phone', code: 'horizontal-overflow' }], jsGap: { hiddenWithoutJsRatio: 0.6 } };
  const afterGood = { summary: { failures: 0, warnings: 0, lcpMs: 1100, cls: 0.01 }, issues: [], jsGap: { hiddenWithoutJsRatio: 0.0 } };
  const goodDiff = compareReports(before, afterGood);
  assert.equal(goodDiff.status, 'improved');
  assert.equal(goodDiff.fixedIssues.length, 2);
  assert.equal(goodDiff.deltas.lcpMs, -2100);

  const regDiff = compareReports(afterGood, before);
  assert.equal(regDiff.status, 'regressed');
  assert.equal(regDiff.introducedIssues.length, 2);
});

test('IndexNow validator accepts generated search-kit payload + key file', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'huento-in-'));
  try {
    const kit = buildSearchKit({ origin: 'https://huento.com', name: 'Huento', summary: 'Web studio.', routes: ['/', '/docs'] });
    for (const [f, c] of Object.entries(kit.files)) {
      const target = path.join(tmp, f);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, c);
    }
    const payload = JSON.parse(kit.files['indexnow-payload.json']);
    const check = validateIndexNowPayload(payload, tmp);
    assert.equal(check.valid, true, check.errors.join('; '));

    fs.unlinkSync(path.join(tmp, `${kit.indexNowKey}.txt`));
    const missing = validateIndexNowPayload(payload, tmp);
    assert.equal(missing.valid, false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

console.log(`\nSecurity & v2 Results: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
