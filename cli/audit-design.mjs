import fs from 'node:fs';
import path from 'node:path';

const SOURCE_EXT = /\.(tsx|jsx|ts|js|mjs|astro|html|css)$/i;
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.astro', '.output']);

const RULES = [
  { id: 'hydration-date-random', severity: 'warn', re: /\b(?:Date\.now|Math\.random)\(\)/, hint: 'Avoid Date.now()/Math.random() during SSR initial render (hydration mismatch).' },
  { id: 'div-onclick', severity: 'warn', re: /<div\b[^>]*\bonClick=/, hint: 'Use semantic <button> or <a> instead of clickable <div>.' },
  { id: 'img-no-alt', severity: 'warn', re: /<img\b(?![^>]*\balt=)[^>]*>/, hint: 'Images should declare alt="" (decorative) or meaningful alt text.' },
  { id: 'dangerously-set-html', severity: 'warn', re: /dangerouslySetInnerHTML/, hint: 'Verify HTML is strictly sanitized or static JSON-LD with < escaped as \\u003c.' },
  { id: 'public-secret-leak', severity: 'error', re: /(NEXT_PUBLIC_|VITE_|PUBLIC_)[A-Z0-9_]*(SECRET|PRIVATE_KEY|SERVICE_ROLE|DATABASE_URL)/, hint: 'Possible secret exposed in public client environment variable.' },
  { id: 'csp-localhost-leak', severity: 'warn', re: /connect-src[^;\n]*(127\.0\.0\.1|localhost)/i, hint: 'CSP connect-src includes localhost/127.0.0.1 — strip dev origins before production deploy.' },
  { id: 'preset-purple-gradient', severity: 'info', re: /from-(purple|indigo|violet)-\d+\s+(via-[a-z]+-\d+\s+)?to-(blue|pink|fuchsia|purple|indigo)-\d+/, hint: 'Default purple/indigo SaaS gradient detected — confirm it matches an owned brand identity.' },
  { id: 'lorem-placeholder', severity: 'warn', re: /\blorem ipsum\b/i, hint: 'Replace placeholder lorem ipsum with real or explicitly labeled sample copy.' }
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (SOURCE_EXT.test(entry.name)) out.push(full);
  }
  return out;
}

export function auditDesignDir(dirPath) {
  const abs = path.resolve(dirPath);
  const files = walk(abs);
  const findings = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const lines = content.split(/\r?\n/);
    const rel = path.relative(abs, file);
    lines.forEach((line, idx) => {
      for (const rule of RULES) {
        if (rule.re.test(line)) {
          findings.push({
            rule: rule.id,
            severity: rule.severity,
            file: rel,
            line: idx + 1,
            message: rule.hint
          });
        }
      }
    });
  }

  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warn').length;
  const info = findings.filter((f) => f.severity === 'info').length;

  return {
    tool: 'huento audit-design',
    scannedFiles: files.length,
    summary: { status: errors > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass', errors, warnings, info },
    findings
  };
}

export function runAuditDesign(flags) {
  const dir = flags.dir || 'src';
  const report = auditDesignDir(String(dir));
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`# Huento Static Design & Hygiene Audit — ${report.summary.status.toUpperCase()}`);
    console.log(`Scanned ${report.scannedFiles} file(s) | Errors: ${report.summary.errors} | Warnings: ${report.summary.warnings} | Notes: ${report.summary.info}`);
    for (const f of report.findings) {
      console.log(`[${f.severity.toUpperCase()}] ${f.file}:${f.line} (${f.rule}) — ${f.message}`);
    }
  }
  if (report.summary.errors > 0) process.exitCode = 1;
  return report;
}
