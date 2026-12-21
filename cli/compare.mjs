import fs from 'node:fs';

export function compareReports(before, after) {
  const bSum = before.summary || {};
  const aSum = after.summary || {};
  const delta = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Number((a - b).toFixed(4)) : null);

  const lcpDelta = delta(aSum.lcpMs, bSum.lcpMs);
  const clsDelta = delta(aSum.cls, bSum.cls);
  const failDelta = delta(aSum.failures, bSum.failures);
  const warnDelta = delta(aSum.warnings, bSum.warnings);

  const beforeCodes = new Set((before.issues || []).map((i) => `${i.view}:${i.code}`));
  const afterCodes = new Set((after.issues || []).map((i) => `${i.view}:${i.code}`));

  const fixed = [...beforeCodes].filter((k) => !afterCodes.has(k));
  const introduced = [...afterCodes].filter((k) => !beforeCodes.has(k));

  const regressed = (failDelta !== null && failDelta > 0) || introduced.length > 0;

  return {
    tool: 'colopha compare',
    status: regressed ? 'regressed' : (fixed.length > 0 || (failDelta ?? 0) < 0 ? 'improved' : 'unchanged'),
    deltas: {
      failures: failDelta,
      warnings: warnDelta,
      lcpMs: lcpDelta,
      cls: clsDelta,
      jsGapHiddenRatio: delta(after.jsGap?.hiddenWithoutJsRatio, before.jsGap?.hiddenWithoutJsRatio)
    },
    fixedIssues: fixed,
    introducedIssues: introduced
  };
}

export function runCompare(flags) {
  if (!flags.before || !flags.after) {
    throw new Error('Usage: colopha compare --before old/report.json --after new/report.json [--json]');
  }
  const before = JSON.parse(fs.readFileSync(String(flags.before), 'utf8'));
  const after = JSON.parse(fs.readFileSync(String(flags.after), 'utf8'));
  const diff = compareReports(before, after);
  if (flags.json) {
    console.log(JSON.stringify(diff, null, 2));
  } else {
    console.log(`# Colopha Report Comparison — ${diff.status.toUpperCase()}`);
    console.log(`Failures Δ: ${diff.deltas.failures} | Warnings Δ: ${diff.deltas.warnings} | LCP Δ: ${diff.deltas.lcpMs ?? 'n/a'}ms | CLS Δ: ${diff.deltas.cls ?? 'n/a'}`);
    if (diff.fixedIssues.length) console.log(`Fixed: ${diff.fixedIssues.join(', ')}`);
    if (diff.introducedIssues.length) console.log(`Introduced: ${diff.introducedIssues.join(', ')}`);
  }
  if (diff.status === 'regressed') process.exitCode = 1;
  return diff;
}
