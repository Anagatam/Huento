import fs from 'node:fs';
import path from 'node:path';
import { auditSearchData } from './audit-search.mjs';
import { auditDesignDir } from './audit-design.mjs';
import { auditBrowser } from './audit-browser.mjs';
import { writeFileSafe } from './lib/safety.mjs';

export async function runShipCheckData({
  file = null,
  url = null,
  root = null,
  srcDir = null,
  origin = '',
  robotsPath = null,
  llmsPath = null,
  sitemapPath = null,
  outDir = '.colopha/ship-check',
  skipBrowser = false,
  quick = false,
  steps = null
} = {}) {
  const sections = {};
  const blockers = [];
  let score = 100;

  // 1. Static source hygiene (optional if srcDir exists)
  if (srcDir && fs.existsSync(srcDir)) {
    const design = auditDesignDir(srcDir);
    sections.design = design;
    score -= design.summary.errors * 15;
    score -= Math.min(15, design.summary.warnings * 3);
    for (const f of design.findings.filter((x) => x.severity === 'error')) {
      blockers.push(`[design] ${f.file}:${f.line} ${f.rule} — ${f.message}`);
    }
  }

  // 2. Static SEO + LLM/AI Search audit
  let html = null;
  if (file && fs.existsSync(file)) {
    html = fs.readFileSync(file, 'utf8');
  }
  const robotsTxt = robotsPath && fs.existsSync(robotsPath) ? fs.readFileSync(robotsPath, 'utf8') : null;
  const llmsTxt = llmsPath && fs.existsSync(llmsPath) ? fs.readFileSync(llmsPath, 'utf8') : null;

  if (html !== null) {
    const search = auditSearchData({ html, origin, robotsTxt, llmsTxt });
    sections.search = search;
    score -= search.summary.failures * 15;
    score -= Math.min(15, search.summary.warnings * 3);
    for (const c of search.checks.filter((x) => x.status === 'fail')) {
      blockers.push(`[search] ${c.id} — ${c.message}`);
    }
  }

  // 3. Sitemap quick sanity check
  if (sitemapPath && fs.existsSync(sitemapPath)) {
    const xml = fs.readFileSync(sitemapPath, 'utf8');
    const urlCount = (xml.match(/<loc>/gi) || []).length;
    sections.sitemap = { path: sitemapPath, validRoot: /<urlset\b/i.test(xml), urlCount };
    if (!sections.sitemap.validRoot || urlCount === 0) {
      score -= 10;
      blockers.push(`[sitemap] Invalid or empty sitemap.xml at ${sitemapPath}`);
    }
  }

  // 4. Live headless Chrome check
  if (!skipBrowser && (file || url)) {
    const browser = await auditBrowser({
      file,
      root,
      url,
      quick,
      steps,
      outDir: path.join(outDir, 'browser'),
      saveScreenshots: true
    });
    sections.browser = {
      summary: browser.summary,
      jsGap: browser.jsGap,
      issues: browser.issues,
      stepResults: browser.stepResults,
      screenshots: browser.views.map((v) => ({ view: v.name, viewport: v.viewport, file: v.screenshot }))
    };
    score -= browser.summary.failures * 15;
    score -= Math.min(15, browser.summary.warnings * 4);
    for (const i of browser.issues.filter((x) => x.severity === 'fail')) {
      blockers.push(`[browser:${i.view}] ${i.code} — ${i.message}`);
    }
  }

  score = Math.max(0, Math.min(100, score));
  const status = blockers.length > 0 ? 'fail' : (score < 90 ? 'warn' : 'pass');

  const report = {
    tool: 'colopha ship-check',
    checkedAt: new Date().toISOString(),
    status,
    score,
    blockerCount: blockers.length,
    blockers,
    sections
  };

  if (outDir) {
    writeFileSafe(path.join(outDir, 'ship-report.json'), JSON.stringify(report, null, 2) + '\n');
    const md = [
      `# Colopha Launch Readiness Report — ${status.toUpperCase()} (${score}/100)`,
      ``,
      `- **Checked:** ${report.checkedAt}`,
      `- **Blockers:** ${blockers.length}`,
      ``,
      blockers.length ? `## Blockers\n${blockers.map((b) => `- ${b}`).join('\n')}` : `## Blockers\nNone — clear for launch review.`,
      ``
    ];
    if (sections.search) {
      md.push(`## Search & LLM Audit\n- Status: \`${sections.search.summary.status}\` | Passed: ${sections.search.summary.passed} | Warnings: ${sections.search.summary.warnings} | Failures: ${sections.search.summary.failures}\n`);
    }
    if (sections.browser) {
      md.push(`## Live Headless Chrome\n- Status: \`${sections.browser.summary.status}\` | Views: ${sections.browser.summary.viewportsChecked} | LCP: ${sections.browser.summary.lcpMs ?? 'n/a'}ms | CLS: ${sections.browser.summary.cls}\n`);
    }
    if (sections.sitemap) {
      md.push(`## Sitemap\n- Valid: ${sections.sitemap.validRoot} | URLs: ${sections.sitemap.urlCount}\n`);
    }
    writeFileSafe(path.join(outDir, 'ship-report.md'), md.join('\n') + '\n');
  }

  return report;
}

export async function runShipCheck(flags) {
  let steps = null;
  if (flags.steps) steps = JSON.parse(fs.readFileSync(String(flags.steps), 'utf8'));
  const report = await runShipCheckData({
    file: flags.file || null,
    url: flags.url || null,
    root: flags.root || null,
    srcDir: flags.src || null,
    origin: flags.origin || '',
    robotsPath: flags.robots || null,
    llmsPath: flags.llms || null,
    sitemapPath: flags.sitemap || null,
    outDir: flags.out || '.colopha/ship-check',
    skipBrowser: Boolean(flags['skip-browser']),
    quick: Boolean(flags.quick),
    steps
  });

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`# Colopha Ship-Check — ${report.status.toUpperCase()} (${report.score}/100)`);
    console.log(`Blockers: ${report.blockerCount}`);
    for (const b of report.blockers) console.log(`  [BLOCKER] ${b}`);
    if (report.sections.browser?.summary) {
      const b = report.sections.browser.summary;
      console.log(`Browser: ${b.status.toUpperCase()} | views=${b.viewportsChecked} | LCP=${b.lcpMs ?? 'n/a'}ms | CLS=${b.cls}`);
    }
    if (report.sections.search?.summary) {
      const s = report.sections.search.summary;
      console.log(`Search/GEO: ${s.status.toUpperCase()} | pass=${s.passed} warn=${s.warnings} fail=${s.failures}`);
    }
  }
  if (report.status === 'fail') process.exitCode = 1;
  return report;
}
