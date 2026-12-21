import fs from 'node:fs';
import { loadCatalog, safeFetchText } from './lib/safety.mjs';
import { extractHtmlSummary } from './lib/html-extract.mjs';

function parseRobotsBlocks(robotsTxt) {
  const blocks = [];
  let current = null;
  for (const rawLine of String(robotsTxt || '').split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();
    if (key === 'user-agent') {
      if (current && current.rules.length > 0) {
        blocks.push(current);
        current = { agents: [val.toLowerCase()], rules: [] };
      } else if (current) {
        current.agents.push(val.toLowerCase());
      } else {
        current = { agents: [val.toLowerCase()], rules: [] };
      }
    } else if (key === 'allow' || key === 'disallow') {
      if (!current) current = { agents: ['*'], rules: [] };
      current.rules.push({ type: key, path: val });
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

function isRootBlockedFor(agent, blocks) {
  const target = agent.toLowerCase();
  const specific = blocks.filter((b) => b.agents.includes(target));
  const applicable = specific.length ? specific : blocks.filter((b) => b.agents.includes('*'));
  if (!applicable.length) return false;
  let blocked = false;
  for (const b of applicable) {
    for (const r of b.rules) {
      if (r.type === 'disallow' && r.path === '/') blocked = true;
      if (r.type === 'allow' && r.path === '/') blocked = false;
    }
  }
  return blocked;
}

export function auditSearchData({ html, origin = '', robotsTxt = null, llmsTxt = null, xRobotsTag = '' } = {}) {
  const parsed = extractHtmlSummary(html);
  const crawlers = loadCatalog('crawlers').crawlers;
  const checks = [];

  const add = (id, category, severity, status, message) => {
    checks.push({ id, category, severity, status, message });
  };

  // Traditional SEO checks
  add('html-lang', 'traditional', 'error', parsed.lang ? 'pass' : 'fail',
    parsed.lang ? `lang="${parsed.lang}"` : 'Missing lang attribute on <html>.');

  const tLen = parsed.title.length;
  add('title-present', 'traditional', 'error', tLen === 0 ? 'fail' : (tLen < 20 || tLen > 70 ? 'warn' : 'pass'),
    tLen === 0 ? 'Missing <title>.' : `Title (${tLen} chars): "${parsed.title}"`);

  const dLen = parsed.description.length;
  add('meta-description', 'traditional', 'warn', dLen === 0 ? 'warn' : (dLen < 50 || dLen > 170 ? 'warn' : 'pass'),
    dLen === 0 ? 'Missing meta description.' : `Meta description (${dLen} chars).`);

  add('viewport-meta', 'traditional', 'error', parsed.viewport ? 'pass' : 'fail',
    parsed.viewport ? `Viewport present.` : 'Missing responsive <meta name="viewport">.');

  add('canonical-url', 'traditional', 'warn', parsed.canonical ? 'pass' : 'warn',
    parsed.canonical ? `Canonical: ${parsed.canonical}` : 'Missing <link rel="canonical">.');

  const hasNoindex = /noindex/i.test(parsed.robotsMeta) || /noindex/i.test(xRobotsTag);
  add('no-accidental-noindex', 'traditional', 'error', hasNoindex ? 'fail' : 'pass',
    hasNoindex ? `noindex directive detected (${parsed.robotsMeta || xRobotsTag}).` : 'No noindex directive.');

  const h1Count = parsed.headings.filter((h) => h.level === 1).length;
  add('single-h1', 'traditional', 'warn', h1Count === 1 ? 'pass' : 'warn',
    h1Count === 1 ? 'Exactly one <h1> found.' : `Found ${h1Count} <h1> elements (expected 1).`);

  // Social / OG
  const ogMissing = ['title', 'description', 'image', 'url'].filter((k) => !parsed.og[k]);
  add('og-complete', 'social', 'warn', ogMissing.length === 0 ? 'pass' : 'warn',
    ogMissing.length === 0 ? 'OpenGraph tags complete.' : `Missing OpenGraph tag(s): ${ogMissing.join(', ')}.`);

  add('twitter-card', 'social', 'info', parsed.twitter.card ? 'pass' : 'warn',
    parsed.twitter.card ? `twitter:card="${parsed.twitter.card}"` : 'Missing twitter:card metadata.');

  // Structured data (JSON-LD)
  const invalidLd = parsed.jsonLdBlocks.filter((b) => !b.valid);
  const validLd = parsed.jsonLdBlocks.filter((b) => b.valid);
  if (invalidLd.length > 0) {
    add('json-ld-valid', 'structured-data', 'error', 'fail', `Invalid JSON-LD block: ${invalidLd[0].error}`);
  } else if (validLd.length === 0) {
    add('json-ld-valid', 'structured-data', 'warn', 'warn', 'No JSON-LD structured data found.');
  } else {
    const types = parsed.llmReaderView.schemaTypes;
    add('json-ld-valid', 'structured-data', 'warn', types.length ? 'pass' : 'warn',
      types.length ? `Valid JSON-LD schema types: ${types.join(', ')}.` : 'JSON-LD parsed, but no @type detected.');
  }

  // Raw HTML crawlability & LLM/GEO extractability
  const spaShellRisk = parsed.hasSpaRootMount && parsed.wordCount < 40;
  add('raw-html-text', 'llm-geo', 'error', spaShellRisk || parsed.wordCount < 25 ? 'fail' : 'pass',
    spaShellRisk
      ? `Empty SPA mount detected with only ${parsed.wordCount} readable words in raw HTML. Non-JS & many LLM crawlers may miss this page. Use SSR/SSG (Next.js/Astro).`
      : `${parsed.wordCount} readable words visible in raw HTML without executing JS.`);

  const imgsMissingAlt = parsed.images.filter((i) => !i.hasAlt && !i.ariaHidden);
  add('image-alt', 'a11y-search', 'warn', imgsMissingAlt.length === 0 ? 'pass' : 'warn',
    imgsMissingAlt.length === 0 ? `All ${parsed.images.length} images declare alt or aria-hidden.` : `${imgsMissingAlt.length} image(s) missing alt attribute.`);

  const imgsMissingDim = parsed.images.filter((i) => !i.hasDimensions);
  add('image-dimensions', 'perf', 'info', imgsMissingDim.length === 0 ? 'pass' : 'warn',
    imgsMissingDim.length === 0 ? 'All images declare width and height.' : `${imgsMissingDim.length} image(s) missing width/height (CLS risk).`);

  const hasLandmarks = parsed.landmarks.main && (parsed.landmarks.header || parsed.landmarks.nav || parsed.landmarks.footer);
  add('semantic-landmarks', 'a11y-search', 'warn', hasLandmarks ? 'pass' : 'warn',
    hasLandmarks ? 'Semantic landmarks present (<main> + header/nav/footer).' : 'Missing <main> or structural landmarks.');

  // Robots.txt audit across traditional search & AI crawlers
  let crawlerMatrix = null;
  if (robotsTxt !== null) {
    const blocks = parseRobotsBlocks(robotsTxt);
    const hasSitemap = /^sitemap:\s*https?:\/\//im.test(robotsTxt);
    add('robots-sitemap', 'traditional', 'warn', hasSitemap ? 'pass' : 'warn',
      hasSitemap ? 'robots.txt declares a Sitemap URL.' : 'robots.txt is missing a Sitemap: directive.');

    const blockedSearch = [];
    const trainingStatus = [];
    crawlerMatrix = crawlers.map((c) => {
      const blocked = isRootBlockedFor(c.userAgent, blocks);
      if ((c.role === 'search' || c.role === 'user-fetch') && blocked) blockedSearch.push(c.userAgent);
      if (c.role === 'training') trainingStatus.push({ bot: c.userAgent, policy: blocked ? 'disallow' : 'allow' });
      return { userAgent: c.userAgent, vendor: c.vendor, role: c.role, policy: blocked ? 'disallow' : 'allow' };
    });

    add('robots-search-bots', 'llm-geo', 'error', blockedSearch.length === 0 ? 'pass' : 'fail',
      blockedSearch.length === 0
        ? 'All tracked search & AI citation bots are allowed.'
        : `Blocked search/citation bot(s): ${blockedSearch.join(', ')}.`);

    add('robots-training-policy', 'llm-geo', 'info', 'pass',
      `AI training bots — allowed: ${trainingStatus.filter((t) => t.policy === 'allow').length}, disallowed: ${trainingStatus.filter((t) => t.policy === 'disallow').length}.`);
  }

  // llms.txt check
  if (llmsTxt !== null) {
    const hasTitle = /^#\s+\S+/m.test(llmsTxt);
    const hasLink = /\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(llmsTxt);
    add('llms-txt', 'llm-geo', 'info', hasTitle && hasLink ? 'pass' : 'warn',
      hasTitle && hasLink ? 'llms.txt has H1 heading and structured links.' : 'llms.txt is missing either an H1 heading or markdown links.');
  } else {
    add('llms-txt', 'llm-geo', 'info', 'warn', 'No llms.txt provided for audit (optional recommended for docs/content/SaaS sites).');
  }

  const fails = checks.filter((c) => c.status === 'fail');
  const warns = checks.filter((c) => c.status === 'warn');
  const passes = checks.filter((c) => c.status === 'pass');

  return {
    tool: 'colopha audit-search',
    origin: origin || null,
    summary: {
      status: fails.length > 0 ? 'fail' : (warns.length > 0 ? 'warn' : 'pass'),
      passed: passes.length,
      warnings: warns.length,
      failures: fails.length,
      wordCount: parsed.wordCount,
      spaShellRisk
    },
    checks,
    crawlerMatrix,
    llmReaderView: parsed.llmReaderView
  };
}

export async function runAuditSearch(flags) {
  let html = '';
  let origin = flags.origin || '';
  let xRobotsTag = '';
  let robotsTxt = null;
  let llmsTxt = null;

  if (flags.file) {
    html = fs.readFileSync(String(flags.file), 'utf8');
  } else if (flags.url) {
    const fetched = await safeFetchText(String(flags.url), { allowPublic: Boolean(flags['allow-remote']) });
    html = fetched.body;
    xRobotsTag = fetched.xRobotsTag;
    if (!origin) origin = new URL(fetched.url).origin;
    if (!flags.robots) {
      try {
        const r = await safeFetchText(`${origin}/robots.txt`, { allowPublic: Boolean(flags['allow-remote']) });
        if (r.status === 200) robotsTxt = r.body;
      } catch { /* optional */ }
    }
    if (!flags.llms) {
      try {
        const l = await safeFetchText(`${origin}/llms.txt`, { allowPublic: Boolean(flags['allow-remote']) });
        if (l.status === 200) llmsTxt = l.body;
      } catch { /* optional */ }
    }
  } else {
    throw new Error('Provide either --file <path.html> or --url <http://127.0.0.1:...>');
  }

  if (flags.robots) robotsTxt = fs.readFileSync(String(flags.robots), 'utf8');
  if (flags.llms) llmsTxt = fs.readFileSync(String(flags.llms), 'utf8');

  const report = auditSearchData({ html, origin, robotsTxt, llmsTxt, xRobotsTag });
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`# Colopha Search & LLM Audit — ${report.summary.status.toUpperCase()}`);
    console.log(`Passed: ${report.summary.passed} | Warnings: ${report.summary.warnings} | Failures: ${report.summary.failures} | Raw words: ${report.summary.wordCount}\n`);
    for (const c of report.checks) {
      const tag = c.status === 'pass' ? 'PASS' : c.status === 'warn' ? 'WARN' : 'FAIL';
      console.log(`[${tag}] (${c.category}) ${c.id}: ${c.message}`);
    }
    console.log(`\nLLM Reader View:`);
    console.log(`  Title: ${report.llmReaderView.title || '(none)'}`);
    console.log(`  Schema: ${report.llmReaderView.schemaTypes.join(', ') || '(none)'}`);
    console.log(`  Excerpt: ${report.llmReaderView.keyFactsExcerpt.slice(0, 180)}...`);
  }
  if (report.summary.failures > 0) process.exitCode = 1;
  return report;
}
