import { loadCatalog, csvList, writeFileSafe } from './lib/safety.mjs';
import { checkFreshness } from './lib/freshness.mjs';

const VALID_BUDGETS = new Set(['free', 'lean', 'scale']);
const TIER_RANK = { free: 0, lean: 1, scale: 2 };

export function decideStack({ kind = 'marketing', budget = 'free', features = [] } = {}) {
  const catalog = loadCatalog('stack-catalog');
  const archetypes = loadCatalog('archetypes').archetypes;
  const archetype = archetypes[kind] || archetypes.marketing;
  const safeKind = archetypes[kind] ? kind : 'marketing';
  const safeBudget = VALID_BUDGETS.has(budget) ? budget : 'free';
  const featureSet = new Set(Array.isArray(features) ? features : csvList(features));

  const decisions = [];

  for (const layer of catalog.layers) {
    const needed = Boolean(layer.alwaysNeeded) || (layer.feature && featureSet.has(layer.feature));
    if (!needed) continue;

    // Pick best matching option for this budget & archetype
    const options = layer.options || [];
    const freeOpt = options.find((o) => o.tier === 'free') || null;
    const paidOpt = options.find((o) => o.tier === 'lean') || options.find((o) => o.tier === 'scale') || null;

    let recommended;
    if (layer.id === 'framework') {
      const preferred = archetype.preferredStacks || ['nextjs', 'astro'];
      recommended = options.find((o) => o.id === preferred[0]) || options[0];
    } else if (safeBudget === 'free') {
      recommended = freeOpt || options[0];
    } else if (safeBudget === 'lean') {
      // Prefer lean option when available; otherwise free (if great) or scale
      const leanMatch = options.find((o) => o.tier === 'lean' && (!o.bestFor || o.bestFor.includes(safeKind) || o.bestFor.includes(archetype.preferredStacks?.[0])));
      recommended = leanMatch || options.find((o) => o.tier === 'lean') || freeOpt || options[0];
    } else {
      recommended = options.find((o) => o.tier === 'scale') || options.find((o) => o.tier === 'lean') || options[0];
    }

    const requiresPaidWarning =
      safeBudget === 'free' && recommended && TIER_RANK[recommended.tier] > 0;

    decisions.push({
      layer: layer.id,
      label: layer.label,
      recommended: {
        id: recommended.id,
        name: recommended.name,
        tier: recommended.tier,
        pros: recommended.pros,
        tradeoffs: recommended.tradeoffs,
        upgradeTrigger: recommended.upgradeTrigger || recommended.upgradeNote || null,
        docsUrl: recommended.docsUrl,
        lastVerified: recommended.lastVerified
      },
      freePath: freeOpt ? { id: freeOpt.id, name: freeOpt.name, docsUrl: freeOpt.docsUrl } : null,
      paidPath: paidOpt ? { id: paidOpt.id, name: paidOpt.name, tier: paidOpt.tier, docsUrl: paidOpt.docsUrl } : null,
      note: requiresPaidWarning
        ? 'No truly zero-fee option exists for this layer; plan for transaction/usage fees.'
        : null
    });
  }

  const freshness = checkFreshness();
  const stackStale = freshness.catalogs.find((c) => c.catalog === 'stack-catalog.json')?.stale || [];

  return {
    tool: 'colopha decide',
    kind: safeKind,
    archetypeLabel: archetype.label,
    budget: safeBudget,
    requestedFeatures: [...featureSet],
    renderingStrategy: archetype.rendering,
    recommendedSchemaTypes: archetype.schemaTypes,
    decisions,
    searchSetup: {
      free: [
        'Google Search Console (indexing + Core Web Vitals + AI Overviews/Search performance)',
        'Microsoft Bing Webmaster Tools (1-click import from GSC; feeds Bing & Copilot)',
        'IndexNow API key file (instant pushes to Bing, Yandex, Seznam, Naver)',
        safeKind === 'place' ? 'Google Business Profile + Apple Business Connect' : 'Generate /llms.txt + clean JSON-LD structured data'
      ],
      paidOptional: [
        'Ahrefs / Semrush (competitive keyword & backlink tracking)',
        'Screaming Frog Pro (deep multi-thousand-page crawls)',
        'PostHog / Plausible (funnels & AI referral segmentation)'
      ]
    },
    staleWarnings: stackStale,
    reminder: 'Exact pricing and free-tier quotas change often. Always verify live vendor pricing pages and commercial-use clauses before launch.'
  };
}

export function formatDecisionMarkdown(plan) {
  const lines = [
    `# Colopha Stack & Budget Blueprint`,
    ``,
    `- **Site Type:** ${plan.archetypeLabel} (\`${plan.kind}\`)`,
    `- **Budget Mode:** \`${plan.budget}\``,
    `- **Rendering:** ${plan.renderingStrategy}`,
    `- **JSON-LD Schema:** ${plan.recommendedSchemaTypes.length ? plan.recommendedSchemaTypes.join(', ') : 'None (private app)'}`,
    ``,
    `## Layer Decisions (Free vs. Paid)`,
    ``
  ];

  for (const d of plan.decisions) {
    lines.push(`### ${d.label}`);
    lines.push(`- **Recommended (\`${d.recommended.tier}\`):** ${d.recommended.name}`);
    lines.push(`  - *Why:* ${d.recommended.pros}`);
    lines.push(`  - *Trade-off:* ${d.recommended.tradeoffs}`);
    if (d.recommended.upgradeTrigger) lines.push(`  - *Upgrade trigger:* ${d.recommended.upgradeTrigger}`);
    if (d.freePath && d.freePath.id !== d.recommended.id) lines.push(`- **Free option:** ${d.freePath.name}`);
    if (d.paidPath && d.paidPath.id !== d.recommended.id) lines.push(`- **Paid option (\`${d.paidPath.tier}\`):** ${d.paidPath.name}`);
    if (d.note) lines.push(`- **Note:** ${d.note}`);
    lines.push(``);
  }

  lines.push(`## Search & LLM Discovery Setup`);
  lines.push(`**Free (required baseline):**`);
  for (const item of plan.searchSetup.free) lines.push(`- ${item}`);
  lines.push(``);
  lines.push(`**Paid (optional at scale):**`);
  for (const item of plan.searchSetup.paidOptional) lines.push(`- ${item}`);

  if (plan.staleWarnings.length) {
    lines.push(``);
    lines.push(`> **Freshness warning:** ${plan.staleWarnings.length} catalog item(s) are older than 90 days. Verify live vendor pricing/docs.`);
  }
  return lines.join('\n') + '\n';
}

export function runDecide(flags) {
  const plan = decideStack({
    kind: flags.kind || 'marketing',
    budget: flags.budget || 'free',
    features: csvList(flags.features)
  });
  if (flags.out && typeof flags.out === 'string') {
    const body = flags.out.endsWith('.md') ? formatDecisionMarkdown(plan) : JSON.stringify(plan, null, 2) + '\n';
    writeFileSafe(flags.out, body);
  }
  if (flags.json) {
    console.log(JSON.stringify(plan, null, 2));
  } else {
    console.log(formatDecisionMarkdown(plan));
  }
  return plan;
}
