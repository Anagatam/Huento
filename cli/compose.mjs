import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadCatalog, writeFileSafe } from './lib/safety.mjs';

function recentFilePath() {
  const base = process.env.HUENTO_TMP || os.tmpdir();
  const userTag = (process.env.USER || process.env.USERNAME || 'default').replace(/[^a-z0-9_-]/gi, '');
  return path.join(base, `huento-compose-recent-${userTag}.json`);
}

function readRecentSignatures() {
  if (process.env.HUENTO_RECENT === 'off') return [];
  const file = recentFilePath();
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return Array.isArray(parsed.signatures) ? parsed.signatures.slice(-20) : [];
  } catch {
    return [];
  }
}

function saveRecentSignature(sig) {
  if (process.env.HUENTO_RECENT === 'off') return;
  try {
    const next = [...readRecentSignatures().filter((s) => s !== sig), sig].slice(-20);
    writeFileSafe(recentFilePath(), JSON.stringify({ signatures: next }, null, 2) + '\n');
  } catch {
    // Non-fatal
  }
}

function seededInt(seedStr, mod, salt = '') {
  const hash = crypto.createHash('sha256').update(`${seedStr}|${salt}`).digest();
  return hash.readUInt32BE(0) % mod;
}

function formatBigCount(n) {
  const s = n.toString();
  if (s.length <= 9) return Number(s).toLocaleString('en-US');
  const exp = s.length - 1;
  const lead = `${s[0]}.${s.slice(1, 3)}`;
  return `${lead} × 10^${exp}`;
}

export function computeCombinationSpace(matrix = loadCatalog('design-matrix')) {
  const axes = {
    headerBanners: matrix.headerBanners.length,
    headers: matrix.headers.length,
    buttonSystems: matrix.buttonSystems.length,
    buttonShapes: matrix.buttonShapes.length,
    buttonHovers: matrix.buttonHovers.length,
    surfaceSystems: matrix.surfaceSystems.length,
    borderSystems: matrix.borderSystems.length,
    spacingRhythms: matrix.spacingRhythms.length,
    elevationSystems: matrix.elevationSystems.length,
    radiusScales: matrix.radiusScales.length,
    motionProfiles: matrix.motionProfiles.length,
    sectionTransitions: matrix.sectionTransitions.length,
    ambientEffects: matrix.ambientEffects.length
  };
  const sectionAxes = {};
  let total = 1n;
  for (const [, count] of Object.entries(axes)) total *= BigInt(count);
  for (const [role, list] of Object.entries(matrix.sectionRoles)) {
    sectionAxes[role] = list.length;
    total *= BigInt(list.length);
  }
  const chromeAndMotionOnly = BigInt(axes.headerBanners)
    * BigInt(axes.headers)
    * BigInt(axes.buttonSystems)
    * BigInt(axes.buttonShapes)
    * BigInt(axes.buttonHovers)
    * BigInt(axes.surfaceSystems)
    * BigInt(axes.motionProfiles)
    * BigInt(sectionAxes['footer-banner'])
    * BigInt(sectionAxes.footer);

  return {
    totalExact: total.toString(),
    totalFormatted: formatBigCount(total),
    chromeAndMotionExact: chromeAndMotionOnly.toString(),
    chromeAndMotionFormatted: formatBigCount(chromeAndMotionOnly),
    axes,
    sectionAxes
  };
}

function pickFrom(list, seed, salt, avoidIds = null) {
  if (!list.length) return null;
  if (avoidIds && avoidIds.size > 0) {
    const filtered = list.filter((item) => !avoidIds.has(item.id));
    if (filtered.length > 0) {
      return filtered[seededInt(seed, filtered.length, salt)];
    }
  }
  return list[seededInt(seed, list.length, salt)];
}

function buildCssVars(spec) {
  const m = spec.motion;
  const r = spec.radiusScale;
  const bs = spec.button.shape;
  return [
    `/* Huento Compose v2.1 — Signature ${spec.signatureHash} */`,
    `:root {`,
    `  --huento-header-height: ${spec.header.heightPx}px;`,
    `  --huento-banner-height: ${spec.headerBanner.heightPx}px;`,
    `  --huento-scroll-offset: ${spec.header.heightPx + (spec.headerBanner.heightPx || 0) + 16}px;`,
    `  --huento-radius-btn: ${bs.radius};`,
    `  --huento-radius-card: ${r.card};`,
    `  --huento-radius-input: ${r.input};`,
    `  --huento-radius-badge: ${r.badge};`,
    `  --huento-dur-micro: ${m.durationMicro}ms;`,
    `  --huento-dur-ui: ${m.durationUi}ms;`,
    `  --huento-dur-enter: ${m.durationEnter}ms;`,
    `  --huento-dur-modal: ${m.durationModal}ms;`,
    `  --huento-dur-hero: ${m.durationHero}ms;`,
    `  --huento-stagger-step: ${m.staggerStep}ms;`,
    `  --huento-stagger-max: ${m.staggerMax}ms;`,
    `  --huento-ease-enter: ${m.easingEnter};`,
    `  --huento-ease-exit: ${m.easingExit};`,
    `}`,
    ``,
    `section[id] { scroll-margin-top: var(--huento-scroll-offset); }`,
    ``,
    `@media (prefers-reduced-motion: reduce) {`,
    `  :root {`,
    `    --huento-dur-micro: 0ms;`,
    `    --huento-dur-ui: 0ms;`,
    `    --huento-dur-enter: 0ms;`,
    `    --huento-dur-modal: 0ms;`,
    `    --huento-dur-hero: 0ms;`,
    `    --huento-stagger-step: 0ms;`,
    `  }`,
    `}`
  ].join('\n') + '\n';
}

function composeSingle(matrix, { kind, goal, depth, brief, seed, media, used }) {
  const safeKind = matrix.sectionCountRules[kind] ? kind : 'marketing';
  const depthKey = ['concise', 'standard', 'flagship'].includes(depth) ? depth : 'standard';
  const countRule = matrix.sectionCountRules[safeKind][depthKey];

  // Header & header banner
  const headerPool = matrix.headers.filter((h) => !h.bestFor || h.bestFor.includes(safeKind));
  const header = pickFrom(headerPool.length >= 4 ? headerPool : matrix.headers, seed, 'header', used.headers);
  const headerBanner = pickFrom(matrix.headerBanners, seed, 'headerBanner', used.headerBanners);

  // Buttons
  const buttonSystem = pickFrom(matrix.buttonSystems, seed, 'buttonSystem', used.buttonSystems);
  const buttonShape = pickFrom(matrix.buttonShapes, seed, 'buttonShape');
  const buttonHover = pickFrom(matrix.buttonHovers, seed, 'buttonHover');

  // Visual system
  const surfaceSystem = pickFrom(matrix.surfaceSystems, seed, 'surfaceSystem');
  const borderSystem = pickFrom(matrix.borderSystems, seed, 'borderSystem');
  const spacingRhythm = pickFrom(matrix.spacingRhythms, seed, 'spacingRhythm');
  const elevationSystem = pickFrom(matrix.elevationSystems, seed, 'elevationSystem');
  const radiusScale = pickFrom(matrix.radiusScales, seed, 'radiusScale');

  // Motion & timing
  const motionPool = safeKind === 'docs' || safeKind === 'dashboard'
    ? matrix.motionProfiles.filter((m) => m.durationEnter <= 400)
    : matrix.motionProfiles;
  const motion = pickFrom(motionPool.length >= 3 ? motionPool : matrix.motionProfiles, seed, 'motion', used.motionProfiles);
  const sectionTransition = pickFrom(matrix.sectionTransitions, seed, 'sectionTransition');
  const ambientEffect = pickFrom(matrix.ambientEffects, seed, 'ambientEffect');

  // Sections in exact order with independently composed variants
  const sectionRoles = [...countRule.roles];
  const sections = sectionRoles.map((role, idx) => {
    const pool = matrix.sectionRoles[role] || [];
    const avoid = role === 'hero' ? used.heroes : role === 'footer' ? used.footers : null;
    const variant = pickFrom(pool, seed, `section:${role}:${idx}`, avoid);
    const alternateSurface = surfaceSystem.id === 'alternating-chapters' && idx % 3 === 2
      ? 'inverted-contrast-band'
      : idx % 2 === 1 ? 'subtle-surface-shift' : 'primary-ground';
    const baseDelayMs = role === 'hero' ? 0 : Math.min(motion.staggerMax, motion.staggerStep * (idx % 4));
    return {
      index: String(idx).padStart(2, '0'),
      role,
      variantId: variant?.id || role,
      variantLabel: variant?.label || role,
      surfaceBand: role === 'footer' ? 'anchor-surface' : alternateSurface,
      padding: role === 'hero' ? 'pt-14 pb-16 lg:pt-20 lg:pb-24' : spacingRhythm.sectionPad,
      transition: role === 'hero' ? 'immediate-paint (never hide LCP behind opacity:0)' : sectionTransition.id,
      delayMs: baseDelayMs,
      interactiveNote: ['interactive-demo', 'pricing', 'faq', 'problem-contrast'].includes(role)
        ? 'Prefer a domain-native interactive control; pause off-screen polling via IntersectionObserver.'
        : 'Keep core copy, headings, and links in raw server-rendered HTML.'
    };
  });

  // Footer banner placed right above footer when depth != concise OR explicitly present
  const footerBanner = depthKey === 'concise'
    ? matrix.sectionRoles['footer-banner'][0]
    : pickFrom(matrix.sectionRoles['footer-banner'], seed, 'footerBanner');
  const footer = sections.find((s) => s.role === 'footer');

  const signatureSource = [
    safeKind, depthKey, headerBanner.id, header.id, buttonSystem.id, buttonShape.id, buttonHover.id,
    surfaceSystem.id, borderSystem.id, spacingRhythm.id, elevationSystem.id, radiusScale.id,
    motion.id, sectionTransition.id, ambientEffect.id, footerBanner.id,
    ...sections.map((s) => `${s.role}=${s.variantId}`)
  ].join('|');
  const signatureHash = crypto.createHash('sha256').update(signatureSource).digest('hex').slice(0, 12);

  // Record used values to guarantee distinct multi-variant outputs
  used.headers.add(header.id);
  used.headerBanners.add(headerBanner.id);
  used.buttonSystems.add(buttonSystem.id);
  used.motionProfiles.add(motion.id);
  const heroSec = sections.find((s) => s.role === 'hero');
  if (heroSec) used.heroes.add(heroSec.variantId);
  if (footer) used.footers.add(footer.variantId);

  const spec = {
    signatureHash,
    kind: safeKind,
    goal,
    depth: depthKey,
    media,
    brief: brief || null,
    headerBanner,
    header,
    button: {
      system: buttonSystem,
      shape: buttonShape,
      hover: buttonHover,
      minTouchTargetPx: 44,
      focusRing: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
      disabledRule: 'opacity-50 cursor-not-allowed pointer-events-none',
      loadingRule: 'Preserve button width, swap label for aria-live spinner + status text.'
    },
    surfaceSystem,
    borderSystem,
    spacingRhythm,
    elevationSystem,
    radiusScale,
    motion: {
      ...motion,
      sectionTransition,
      ambientEffect,
      reducedMotionRule: 'Disable parallax, canvas loops, and slide transforms under prefers-reduced-motion: reduce.'
    },
    sectionPlan: {
      recommendedCount: sections.length,
      range: countRule.range,
      rationale: countRule.rationale,
      sections
    },
    footerBanner,
    footer: {
      id: footer?.variantId || 'four-col-structured',
      label: footer?.variantLabel || 'Structured footer'
    },
    guardrails: [
      'Never truncate visible headings, table headers, or labels with ellipsis on desktop.',
      'Ensure all declared CSS font families actually load in document.fonts (zero silent fallback).',
      'Keep floating pills, collapsed headers, and mobile toggles out of content reading paths.',
      'Pause off-screen animations and background API polling with IntersectionObserver.',
      'Never include localhost or 127.0.0.1 in production CSP connect-src headers.'
    ]
  };
  spec.cssTokens = buildCssVars(spec);
  return spec;
}

export function composeDesign({
  kind = 'saas',
  goal = 'convert',
  depth = 'standard',
  brief = '',
  media = 'ui',
  seed = null,
  fresh = false,
  variants = 1
} = {}) {
  const matrix = loadCatalog('design-matrix');
  const space = computeCombinationSpace(matrix);
  const count = Math.max(1, Math.min(8, Number(variants) || 1));
  const useSeed = seed !== null && seed !== undefined && String(seed).trim() !== '';
  const recentSigs = fresh || useSeed ? [] : readRecentSignatures();

  const used = {
    headers: new Set(),
    headerBanners: new Set(),
    buttonSystems: new Set(),
    motionProfiles: new Set(),
    heroes: new Set(),
    footers: new Set()
  };

  const results = [];
  for (let i = 0; i < count; i++) {
    let baseSeed = useSeed
      ? `${seed}:${kind}:${depth}:${brief}:v${i}`
      : `${Date.now()}:${crypto.randomUUID()}:${kind}:${depth}:v${i}`;
    let spec = composeSingle(matrix, { kind, goal, depth, brief, seed: baseSeed, media, used });

    // Avoid repeating a recently drawn signature on unseeded runs
    if (!useSeed && recentSigs.includes(spec.signatureHash)) {
      baseSeed = `${baseSeed}:reroll:${crypto.randomUUID()}`;
      spec = composeSingle(matrix, { kind, goal, depth, brief, seed: baseSeed, media, used });
    }
    if (!useSeed && !fresh && i === 0) {
      saveRecentSignature(spec.signatureHash);
    }
    results.push(spec);
  }

  return {
    tool: 'huento compose',
    version: '2.1.0',
    seedUsed: useSeed ? String(seed) : null,
    combinationSpace: space,
    variantCount: results.length,
    composition: results[0],
    variants: results
  };
}

export function formatComposeMarkdown(output) {
  const lines = [
    `# Huento Combinatorial Design Blueprint (v${output.version})`,
    ``,
    `- **Unique system combinations:** ${output.combinationSpace.totalFormatted} (Chrome + Button + Motion + Footer alone: **${output.combinationSpace.chromeAndMotionFormatted}**)`,
    `- **Seed:** ${output.seedUsed ? `\`${output.seedUsed}\`` : 'fresh randomized draw'}`,
    `- **Variants generated:** ${output.variantCount}`,
    ``
  ];

  output.variants.forEach((v, idx) => {
    lines.push(
      `## ${output.variantCount > 1 ? `Variant ${idx + 1} — ` : ''}Signature \`${v.signatureHash}\``,
      ``,
      `- **Site Profile:** \`${v.kind}\` · depth \`${v.depth}\` · goal \`${v.goal}\` · **${v.sectionPlan.recommendedCount} sections** (range ${v.sectionPlan.range})`,
      `- **Section Rationale:** ${v.sectionPlan.rationale}`,
      `- **Header Banner:** \`${v.headerBanner.id}\` — ${v.headerBanner.label} (${v.headerBanner.heightPx}px${v.headerBanner.dismissible ? ', dismissible' : ''})`,
      `- **Header:** \`${v.header.id}\` — ${v.header.label} (${v.header.heightPx}px) · *Clearance:* ${v.header.clearanceRule}`,
      `- **Buttons:** \`${v.button.system.id}\` + shape \`${v.button.shape.id}\` (\`${v.button.shape.radius}\`) + hover \`${v.button.hover.id}\` · min touch \`${v.button.minTouchTargetPx}px\``,
      `- **Surface / Borders / Elevation / Radius:** \`${v.surfaceSystem.id}\` / \`${v.borderSystem.id}\` / \`${v.elevationSystem.id}\` / \`${v.radiusScale.id}\``,
      `- **Spacing Rhythm:** \`${v.spacingRhythm.id}\` (\`${v.spacingRhythm.sectionPad}\`, \`${v.spacingRhythm.gridGap}\`)`,
      `- **Motion & Timing:** \`${v.motion.id}\` — micro \`${v.motion.durationMicro}ms\`, UI \`${v.motion.durationUi}ms\`, enter \`${v.motion.durationEnter}ms\`, modal \`${v.motion.durationModal}ms\`, hero \`${v.motion.durationHero}ms\`, stagger \`${v.motion.staggerStep}ms\` (cap \`${v.motion.staggerMax}ms\`), easing \`${v.motion.easingEnter}\``,
      `- **Transition / Ambient:** \`${v.motion.sectionTransition.id}\` / \`${v.motion.ambientEffect.id}\``,
      `- **Footer Banner:** \`${v.footerBanner.id}\` — ${v.footerBanner.label}`,
      `- **Footer:** \`${v.footer.id}\` — ${v.footer.label}`,
      ``,
      `### Ordered Sections (${v.sectionPlan.recommendedCount})`,
      ``,
      `| # | Role | Variant | Surface | Transition | Delay |`,
      `| --- | --- | --- | --- | --- | --- |`
    );
    for (const s of v.sectionPlan.sections) {
      lines.push(`| ${s.index} | \`${s.role}\` | \`${s.variantId}\` — ${s.variantLabel} | ${s.surfaceBand} | ${s.transition} | ${s.delayMs}ms |`);
    }
    lines.push(``, `### CSS Timing & Geometry Variables`, ``, '```css', v.cssTokens.trim(), '```', ``);
  });

  lines.push(`### Built-in Guardrails`, ``);
  for (const g of output.composition.guardrails) lines.push(`- ${g}`);
  return lines.join('\n') + '\n';
}

export function runCompose(flags) {
  const output = composeDesign({
    kind: flags.kind || 'saas',
    goal: flags.goal || 'convert',
    depth: flags.depth || 'standard',
    brief: flags.brief || '',
    media: flags.media || 'ui',
    seed: flags.seed ?? null,
    fresh: Boolean(flags.fresh),
    variants: flags.variants ? Number(flags.variants) : 1
  });

  if (flags['css-out'] && typeof flags['css-out'] === 'string') {
    writeFileSafe(flags['css-out'], output.composition.cssTokens);
  }
  if (flags.out && typeof flags.out === 'string') {
    if (flags.out.endsWith('.json')) writeFileSafe(flags.out, JSON.stringify(output, null, 2) + '\n');
    else if (flags.out.endsWith('.css')) writeFileSafe(flags.out, output.composition.cssTokens);
    else writeFileSafe(flags.out, formatComposeMarkdown(output));
  }

  if (flags.json) {
    console.log(JSON.stringify(output, null, 2));
  } else {
    console.log(formatComposeMarkdown(output));
  }
  return output;
}
