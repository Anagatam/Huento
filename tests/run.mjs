#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT_DIR, loadCatalog, writeFileSafe } from '../cli/lib/safety.mjs';
import { contrastRatio } from '../cli/lib/color.mjs';
import { checkFreshness } from '../cli/lib/freshness.mjs';
import { decideStack } from '../cli/decide.mjs';
import { selectDirection } from '../cli/direct.mjs';
import { composeDesign, computeCombinationSpace } from '../cli/compose.mjs';
import { generateTokens } from '../cli/tokens.mjs';
import { planPages } from '../cli/plan-pages.mjs';
import { buildScaffold } from '../cli/scaffold.mjs';
import { buildSearchKit } from '../cli/search-kit.mjs';
import { auditSearchData } from '../cli/audit-search.mjs';
import { auditDesignDir } from '../cli/audit-design.mjs';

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

const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'huento-test-'));

try {
  test('catalogs exist, have unique IDs, and pass freshness', () => {
    const stack = loadCatalog('stack-catalog');
    const crawlers = loadCatalog('crawlers');
    const dirs = loadCatalog('directions');
    const fonts = loadCatalog('fonts');
    assert.ok(stack.layers.length >= 10);
    assert.ok(crawlers.crawlers.length >= 18);
    assert.equal(new Set(crawlers.crawlers.map((c) => c.userAgent)).size, crawlers.crawlers.length);
    assert.equal(new Set(dirs.directions.map((d) => d.id)).size, dirs.directions.length);
    assert.equal(new Set(fonts.pairings.map((f) => f.id)).size, fonts.pairings.length);
    const fresh = checkFreshness();
    assert.equal(fresh.totalStale, 0, 'Freshly authored catalogs should have 0 stale items');
  });

  test('writeFileSafe writes atomically and rejects symlinks', () => {
    const target = path.join(tmpBase, 'nested', 'hello.txt');
    writeFileSafe(target, 'ok');
    assert.equal(fs.readFileSync(target, 'utf8'), 'ok');

    const linkFile = path.join(tmpBase, 'link.txt');
    fs.symlinkSync(target, linkFile);
    assert.throws(() => writeFileSafe(linkFile, 'bad'), /symbolic link/i);

    const linkDir = path.join(tmpBase, 'linked-dir');
    fs.symlinkSync(path.join(tmpBase, 'nested'), linkDir);
    assert.throws(() => writeFileSafe(path.join(linkDir, 'x.txt'), 'bad'), /symbolic link/i);
  });

  test('contrastRatio computes known WCAG 2.2 values accurately', () => {
    assert.equal(contrastRatio('#000000', '#ffffff'), 21);
    assert.equal(contrastRatio('#ffffff', '#ffffff'), 1);
  });

  test('decideStack honors free vs paid budgets and flags payments warning', () => {
    const free = decideStack({ kind: 'saas', budget: 'free', features: ['auth', 'db', 'payments', 'email'] });
    const hostingFree = free.decisions.find((d) => d.layer === 'hosting');
    assert.equal(hostingFree.recommended.tier, 'free');
    const pay = free.decisions.find((d) => d.layer === 'payments');
    assert.ok(pay.note && pay.note.includes('zero-fee'));

    const lean = decideStack({ kind: 'saas', budget: 'lean', features: ['auth', 'db'] });
    assert.equal(lean.decisions.find((d) => d.layer === 'auth').recommended.tier, 'lean');
  });

  test('compose generates reproducible >10^20 combinations, distinct variants, and CSS vars', () => {
    const space = computeCombinationSpace();
    assert.ok(BigInt(space.totalExact) > 10n ** 20n, `expected >10^20 combos, got ${space.totalExact}`);
    assert.ok(BigInt(space.chromeAndMotionExact) > 10n ** 8n, `expected >10^8 chrome/motion combos, got ${space.chromeAndMotionExact}`);

    const a = composeDesign({ kind: 'saas', depth: 'flagship', seed: 'alpha', brief: 'API engine' });
    const b = composeDesign({ kind: 'saas', depth: 'flagship', seed: 'alpha', brief: 'API engine' });
    assert.equal(a.composition.signatureHash, b.composition.signatureHash);
    assert.ok(a.composition.sectionPlan.recommendedCount >= 10);
    assert.ok(a.composition.cssTokens.includes('--huento-dur-enter:'));
    assert.ok(a.composition.cssTokens.includes('prefers-reduced-motion'));

    const multi = composeDesign({ kind: 'marketing', depth: 'standard', seed: 'multi', variants: 3 });
    assert.equal(multi.variants.length, 3);
    assert.equal(new Set(multi.variants.map((v) => v.header.id)).size, 3);
    assert.equal(new Set(multi.variants.map((v) => v.button.system.id)).size, 3);
    assert.equal(new Set(multi.variants.map((v) => v.signatureHash)).size, 3);
  });

  test('selectDirection matches brief cues and reproduces seeded draws', () => {
    const a = selectDirection({ kind: 'saas', brief: 'API latency trace debugger', media: 'ui', seed: 's1' });
    const b = selectDirection({ kind: 'saas', brief: 'API latency trace debugger', media: 'ui', seed: 's1' });
    assert.equal(a.chosen.id, b.chosen.id);
    assert.ok(a.matchedCues.includes('trace'));
    assert.ok(['trace-explainer', 'modular-workbench', 'signal-diagram'].includes(a.chosen.id));
  });

  test('generateTokens outputs Tailwind v4 @theme and catches bad contrast', () => {
    const good = generateTokens({ bg: '#0f1115', fg: '#f4f3ef', accent: '#d95d39' });
    assert.equal(good.hasBodyContrastFailure, false);
    assert.ok(good.css.includes('@theme inline'));
    assert.ok(good.css.includes('prefers-reduced-motion'));

    const bad = generateTokens({ bg: '#222222', fg: '#333333', accent: '#d95d39' });
    assert.equal(bad.hasBodyContrastFailure, true);
  });

  test('planPages and scaffold support Next.js, Astro, Vite, and TanStack Start', () => {
    for (const stack of ['nextjs', 'astro', 'vite-react', 'tanstack-start']) {
      const p = planPages({ kind: 'saas', stack });
      assert.equal(p.stack, stack);
      assert.ok(p.routes.length >= 5);
      const s = buildScaffold({ stack, name: 'Huento', origin: 'https://huento.com' });
      assert.ok(Object.keys(s.files).length >= 1);
    }
  });

  test('search-kit separates search/citation bots from AI training policy', () => {
    const kit = buildSearchKit({
      origin: 'https://huento.com',
      name: 'Huento',
      summary: 'Open-source web studio for coding agents.',
      kind: 'saas',
      aiTraining: 'disallow',
      routes: ['/', '/pricing', '/docs']
    });
    const robots = kit.files['robots.txt'];
    assert.match(robots, /User-agent: OAI-SearchBot\nAllow: \//);
    assert.match(robots, /User-agent: Bingbot\nAllow: \//);
    assert.match(robots, /User-agent: GPTBot\nDisallow: \//);
    assert.match(robots, /User-agent: Google-Extended\nDisallow: \//);
    assert.match(robots, /Sitemap: https:\/\/huento\.com\/sitemap\.xml/);
    assert.doesNotThrow(() => JSON.parse(kit.files['schema.jsonld']));
    assert.doesNotThrow(() => JSON.parse(kit.files['indexnow-payload.json']));
    assert.match(kit.files['llms.txt'], /^# Huento/m);
    assert.match(kit.files['llms-full.txt'], /A2A Agent Card/);
    assert.doesNotThrow(() => JSON.parse(kit.files['.well-known/agent.json']));
    assert.doesNotThrow(() => JSON.parse(kit.files['.well-known/mcp.json']));
  });

  test('auditSearchData passes healthy SSR page and catches SPA JS-gap + blocked bot', () => {
    const kit = buildSearchKit({
      origin: 'https://huento.com',
      name: 'Huento',
      summary: 'Open-source web studio for coding agents.',
      kind: 'saas',
      aiTraining: 'disallow',
      routes: ['/']
    });
    const goodHtml = `<!doctype html><html lang="en"><head>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Huento — Open-source web studio for React and AI search</title>
      <meta name="description" content="Build production Next.js, Astro, and React websites with Free vs. Paid stack decisions, Tailwind v4 tokens, and SEO plus LLM search verification.">
      <link rel="canonical" href="https://huento.com/">
      <meta property="og:title" content="Huento">
      <meta property="og:description" content="Open-source web studio for coding agents.">
      <meta property="og:image" content="https://huento.com/og.png">
      <meta property="og:url" content="https://huento.com/">
      <meta name="twitter:card" content="summary_large_image">
      <script type="application/ld+json">${kit.files['schema.jsonld']}</script>
    </head><body>
      <header><nav><a href="/">Home</a><a href="/pricing">Pricing</a></nav></header>
      <main>
        <h1>Build better React websites from brief to launch</h1>
        <p>Huento helps developers and coding agents plan React architectures, pick free or paid tools honestly, generate accessible Tailwind v4 design tokens, and verify both Google and LLM search visibility without runtime dependencies or telemetry.</p>
        <img src="/demo.webp" alt="Preview of Huento output" width="1200" height="630">
      </main>
      <footer><p>MIT Licensed</p></footer>
    </body></html>`;

    const goodReport = auditSearchData({
      html: goodHtml,
      origin: 'https://huento.com',
      robotsTxt: kit.files['robots.txt'],
      llmsTxt: kit.files['llms.txt']
    });
    assert.equal(goodReport.summary.failures, 0);
    assert.equal(goodReport.summary.warnings, 0);
    assert.equal(goodReport.summary.status, 'pass');

    const badSpa = `<html><head><title>App</title></head><body><div id="root"></div><script src="/app.js"></script></body></html>`;
    const badRobots = `User-agent: *\nDisallow: /\n`;
    const badReport = auditSearchData({ html: badSpa, robotsTxt: badRobots });
    assert.equal(badReport.summary.status, 'fail');
    assert.equal(badReport.summary.spaShellRisk, true);
    assert.ok(badReport.checks.find((c) => c.id === 'robots-search-bots' && c.status === 'fail'));
  });

  test('auditDesignDir catches secrets, hydration hazards, and a11y smells', () => {
    const srcDir = path.join(tmpBase, 'sample-src');
    fs.mkdirSync(srcDir, { recursive: true });
    fs.writeFileSync(path.join(srcDir, 'Bad.tsx'), [
      'const k = process.env.NEXT_PUBLIC_STRIPE_SECRET_KEY;',
      'const csp = "connect-src \'self\' http://127.0.0.1:8000";',
      'export function Bad() {',
      '  const id = Math.random();',
      '  return <div onClick={() => console.log(k, csp, id)}><img src="/x.png" /></div>;',
      '}'
    ].join('\n'));
    const report = auditDesignDir(srcDir);
    assert.equal(report.summary.status, 'fail');
    assert.ok(report.findings.some((f) => f.rule === 'public-secret-leak'));
    assert.ok(report.findings.some((f) => f.rule === 'csp-localhost-leak'));
    assert.ok(report.findings.some((f) => f.rule === 'hydration-date-random'));
    assert.ok(report.findings.some((f) => f.rule === 'div-onclick'));
    assert.ok(report.findings.some((f) => f.rule === 'img-no-alt'));
  });

  test('MCP server responds cleanly to initialize, tools/list, and tools/call', () => {
    const input = [
      JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } }),
      JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
      JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'huento_decide', arguments: { kind: 'marketing', budget: 'free' } } })
    ].join('\n') + '\n';

    const out = execFileSync(process.execPath, [path.join(ROOT_DIR, 'mcp', 'server.mjs')], {
      input,
      encoding: 'utf8'
    });
    const responses = out.trim().split('\n').map((l) => JSON.parse(l));
    assert.equal(responses.length, 3);
    assert.equal(responses[0].result.serverInfo.name, 'huento');
    assert.ok(responses[1].result.tools.length >= 13);
    assert.ok(responses[1].result.tools.some((t) => t.name === 'huento_compose'));
    const decided = JSON.parse(responses[2].result.content[0].text);
    assert.equal(decided.kind, 'marketing');
  });

  test('CLI doctor and freshness commands succeed', () => {
    const doctorOut = execFileSync(process.execPath, [path.join(ROOT_DIR, 'cli', 'index.mjs'), 'doctor'], { encoding: 'utf8' });
    const doctor = JSON.parse(doctorOut);
    assert.equal(doctor.name, 'huento');
    assert.equal(doctor.nodeOk, true);
    assert.equal(doctor.mcpServerExists, true);
  });
} finally {
  fs.rmSync(tmpBase, { recursive: true, force: true });
}

console.log(`\nResults: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
