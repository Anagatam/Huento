import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadCatalog, writeFileSafe } from './lib/safety.mjs';

function recentFilePath() {
  const base = process.env.COLOPHA_TMP || os.tmpdir();
  const userTag = (process.env.USER || process.env.USERNAME || 'default').replace(/[^a-z0-9_-]/gi, '');
  return path.join(base, `colopha-recent-${userTag}.json`);
}

function readRecent() {
  if (process.env.COLOPHA_RECENT === 'off') return { sites: [], dashboards: [] };
  const file = recentFilePath();
  if (!fs.existsSync(file)) return { sites: [], dashboards: [] };
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      sites: Array.isArray(parsed.sites) ? parsed.sites.slice(-10) : [],
      dashboards: Array.isArray(parsed.dashboards) ? parsed.dashboards.slice(-10) : []
    };
  } catch {
    return { sites: [], dashboards: [] };
  }
}

function saveRecent(bucket, id) {
  if (process.env.COLOPHA_RECENT === 'off') return;
  try {
    const cur = readRecent();
    cur[bucket] = [...cur[bucket].filter((x) => x !== id), id].slice(-10);
    writeFileSafe(recentFilePath(), JSON.stringify(cur, null, 2) + '\n');
  } catch {
    // Non-fatal: drawing still works without writing history
  }
}

function deterministicIndex(seedStr, length) {
  const hash = crypto.createHash('sha256').update(String(seedStr)).digest();
  return hash.readUInt32BE(0) % length;
}

const CUE_WORDS = [
  { cue: 'trace', words: ['latency', 'trace', 'debug', 'slow', 'request', 'monitor', 'telemetry', 'api', 'log', 'perf'], prefer: ['trace-explainer', 'modular-workbench', 'signal-diagram'] },
  { cue: 'compare', words: ['compare', 'vs', 'before', 'after', 'calculator', 'pricing', 'switch', 'migrate'], prefer: ['comparison-bench', 'spec-sheet-hero'] },
  { cue: 'docs', words: ['docs', 'documentation', 'sdk', 'cli', 'guide', 'reference', 'manual', 'wiki'], prefer: ['docs-portal', 'modular-workbench'] },
  { cue: '3d', words: ['3d', 'webgl', 'hardware', 'chair', 'lamp', 'watch', 'audio', 'bike', 'camera', 'physical', 'fold'], prefer: ['turntable-showcase', 'material-closeup', 'spec-sheet-hero'] },
  { cue: 'space', words: ['hotel', 'guesthouse', 'cafe', 'restaurant', 'studio', 'venue', 'gallery', 'clinic', 'architecture', 'event', 'room'], prefer: ['full-bleed-window', 'diptych-frame', 'chapter-spine'] },
  { cue: 'index', words: ['archive', 'index', 'catalog', 'collection', 'essays', 'writing', 'library', 'journal'], prefer: ['monograph-index', 'broadsheet-grid', 'gallery-rail'] }
];

export function selectDirection({ kind = 'marketing', brief = '', media = 'none', seed = null, fresh = false } = {}) {
  const directions = loadCatalog('directions').directions;
  const fonts = loadCatalog('fonts').pairings;
  const lowerBrief = String(brief || '').toLowerCase();

  let pool = directions.filter((d) => d.kinds.includes(kind));
  if (!pool.length) pool = directions;

  // Narrow gently by media compatibility when provided
  if (media && media !== 'any') {
    const mediaFit = pool.filter((d) => d.media.includes(media));
    if (mediaFit.length >= 2) pool = mediaFit;
  }

  // Score by brief cues
  const matchedCues = [];
  const scores = new Map(pool.map((d) => [d.id, 1]));
  for (const group of CUE_WORDS) {
    if (group.words.some((w) => lowerBrief.includes(w))) {
      matchedCues.push(group.cue);
      for (const id of group.prefer) {
        if (scores.has(id)) scores.set(id, scores.get(id) + 4);
      }
    }
  }

  const bucket = kind === 'dashboard' ? 'dashboards' : 'sites';
  const recent = fresh || seed !== null ? [] : readRecent()[bucket];

  // Penalize recently drawn directions so consecutive projects stay visually varied
  const ranked = [...pool].sort((a, b) => {
    const sa = scores.get(a.id) - (recent.includes(a.id) ? 3 : 0);
    const sb = scores.get(b.id) - (recent.includes(b.id) ? 3 : 0);
    return sb - sa || a.id.localeCompare(b.id);
  });

  const shortlist = ranked.slice(0, Math.min(5, ranked.length));
  const useSeed = seed !== null && seed !== undefined && seed !== '';
  const pickIdx = useSeed
    ? deterministicIndex(`${seed}:${kind}:${brief}`, shortlist.length)
    : deterministicIndex(`${Date.now()}:${crypto.randomUUID()}:${kind}`, shortlist.length);
  const chosen = useSeed ? shortlist[pickIdx] : (shortlist.find((d) => !recent.includes(d.id)) || shortlist[pickIdx]);

  if (!useSeed && !fresh) {
    saveRecent(bucket, chosen.id);
  }

  const fontPool = fonts.filter((f) => f.tier === 'free' && f.bestFor.includes(kind));
  const fontCandidates = fontPool.length ? fontPool : fonts.filter((f) => f.tier === 'free');
  const fontPick = fontCandidates[deterministicIndex(`${chosen.id}:${kind}`, fontCandidates.length)];

  return {
    tool: 'colopha direct',
    kind,
    media,
    matchedCues,
    chosen,
    suggestedFontPairing: {
      id: fontPick.id,
      label: fontPick.label,
      display: fontPick.display,
      body: fontPick.body,
      mono: fontPick.mono,
      paidUpgradeHint: 'For unmistakable commercial brand voice, pair with a licensed foundry display face (see data/fonts.json).'
    },
    alternatives: shortlist.filter((d) => d.id !== chosen.id).map((d) => ({ id: d.id, family: d.family, summary: d.summary })),
    antiSlopChecklist: [
      'One dominant focal point above the fold',
      'No repeated 3-card border grids or eyebrow pills',
      'No preset purple/blue gradients unless brand-owned',
      'Real semantic HTML for all copy, links, and pricing',
      'Verify desktop (1440), tablet (768), phone (390), and narrow (320) layouts'
    ],
    seedUsed: useSeed ? String(seed) : null
  };
}

export function runDirect(flags) {
  const result = selectDirection({
    kind: flags.kind || 'marketing',
    brief: flags.brief || '',
    media: flags.media || 'none',
    seed: flags.seed ?? null,
    fresh: Boolean(flags.fresh)
  });

  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    const c = result.chosen;
    console.log([
      `# Colopha Direction: ${c.id} (${c.family})`,
      ``,
      `${c.summary}`,
      ``,
      `- **Hero Layout:** ${c.heroLayout}`,
      `- **Tailwind v4 Pattern:** \`${c.tailwindPattern}\``,
      `- **Rendering Split:** ${c.rendering}`,
      `- **Motion:** ${c.motion}`,
      `- **Mobile Order:** ${c.mobileOrder}`,
      `- **Avoid:** ${c.avoid}`,
      `- **Suggested Fonts (Free OFL):** ${result.suggestedFontPairing.display.family} + ${result.suggestedFontPairing.body.family} (\`${result.suggestedFontPairing.id}\`)`,
      ``,
      `Alternatives: ${result.alternatives.map((a) => a.id).join(', ')}`
    ].join('\n'));
  }
  return result;
}
