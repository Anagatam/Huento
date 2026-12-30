#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs, ROOT_DIR } from './lib/safety.mjs';
import { checkFreshness } from './lib/freshness.mjs';
import { findBrowser } from './lib/browser.mjs';
import { runDecide } from './decide.mjs';
import { runDirect } from './direct.mjs';
import { runCompose } from './compose.mjs';
import { runTokens } from './tokens.mjs';
import { runPlanPages } from './plan-pages.mjs';
import { runScaffold } from './scaffold.mjs';
import { runSearchKit } from './search-kit.mjs';
import { runAuditSearch } from './audit-search.mjs';
import { runAuditDesign } from './audit-design.mjs';
import { runAuditBrowser } from './audit-browser.mjs';
import { runMediaLab } from './media-lab.mjs';
import { runRecipes } from './recipes.mjs';
import { runShipCheck } from './ship-check.mjs';
import { runOgGen } from './og-gen.mjs';
import { runCompare } from './compare.mjs';
import { runIndexNow } from './indexnow.mjs';

const HELP = `Huento v2.2.0 — Universal open-source web studio for coding agents

Usage:
  huento <command> [options]

Commands:
  decide         Recommend React stack + Free vs. Paid blueprint
                 --kind <marketing|saas|product|portfolio|ecommerce|place|docs|editorial|dashboard>
                 --budget <free|lean|scale> --features auth,db,cms,payments,email,analytics,3d,media,i18n,ai
                 [--out plan.md|plan.json] [--json]

  direct         Pick from 60 original anti-slop React archetypes (+ anti-repetition history)
                 --kind <kind> --brief "<summary>" --media <photo|ui|3d|illustration|type|data|none>
                 [--seed <str>] [--fresh] [--json]

  compose        Combinatorial design-system composer (>10^22 coherent combinations):
                 header banner, header, buttons + shape + hover, section count, every section variant,
                 surfaces, borders, spacing, motion timings, transitions, ambient layer, footer banner & footer
                 --kind <kind> [--depth concise|standard|flagship] [--goal convert|explain|showcase|document|transact|book]
                 [--brief "<summary>"] [--variants 1..8] [--seed <str>] [--fresh] [--css-out motion.css] [--out spec.md|spec.json] [--json]

  tokens         Generate Tailwind v4 @theme + light/dark CSS vars + WCAG 2.2 contrast report
                 --bg #0f1115 --fg #f4f3ef --accent #d95d39 [--font-preset <id>] [--out tokens.css] [--json]

  plan-pages     Architect routes, SSG/SSR/client rendering, sections & UI state matrix
                 --kind <kind> --stack <nextjs|astro|vite-react|tanstack-start> [--out pages.json]

  scaffold       Generate stack-native SEO/metadata/security starter files
                 --stack <nextjs|astro|vite-react|tanstack-start> --name "<Brand>" --origin <url> [--out .]

  recipes        List or copy accessible React/TSX production starters
                 list [--json] | add <id> [--out src/components]

  media-lab      Inspect local images in offline Chrome: dimensions, aspect ratio, dominant colors & React snippet
                 --dir public/images [--out media.json]

  og-gen         Generate a crisp 1200x630 OpenGraph / social share PNG locally via headless Chrome
                 --title "<Headline>" --subtitle "<1 sentence>" [--tag "TAG"] [--domain example.com]
                 [--bg #0e1015] [--accent #e0633c] [--out public/og-image.png]

  search-kit     Generate robots.txt (search vs. training bots), sitemap.xml, llms.txt, JSON-LD & IndexNow key
                 --origin <url> --name "<Brand>" --summary "<1 sentence>" --kind <kind>
                 [--ai-training allow|disallow] [--routes /,/pricing] [--same-as url1,url2] [--out public] [--json]

  indexnow       Validate (dry-run default) or submit IndexNow URLs to Bing/Copilot, Yandex & Naver
                 [--payload public/indexnow-payload.json] [--public-dir public] [--submit]

  audit-search   Static SEO + LLM/AI Search (GEO/AEO) + raw HTML + robots.txt + llms.txt audit
                 (--file <index.html> | --url <loopback-url [--allow-remote]>)
                 [--robots public/robots.txt] [--llms public/llms.txt] [--origin <url>] [--json]

  audit-design   Static React/TSX/HTML anti-slop, a11y, hydration & secret-leak scan
                 [--dir src] [--json]

  audit-browser  LIVE headless Chrome audit (zero npm deps via --remote-debugging-pipe)
                 (--file <index.html> [--root dist] [--spa] | --url <http://127.0.0.1:PORT [--allow-remote]>)
                 [--quick] [--steps steps.json] [--out .huento/audit] [--no-screenshots] [--json]

  compare        Diff two audit-browser report.json files for regressions or improvements
                 --before old/report.json --after new/report.json [--json]

  ship-check     Unified launch gate (design + search/GEO + sitemap + live Chrome) with 0–100 score & blockers
                 --file dist/index.html [--src src] [--robots public/robots.txt] [--llms public/llms.txt]
                 [--sitemap public/sitemap.xml] [--origin <url>] [--steps steps.json] [--out .huento/ship-check]
                 [--quick] [--skip-browser] [--json]

  freshness      Check if data/*.json pricing/crawler registries are older than 90 days [--json]
  doctor         Check Node version, Chrome/Chromium availability, catalogs, recipes & MCP server
`;

function runFreshness(flags) {
  const report = checkFreshness();
  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Huento Catalog Freshness (${report.checkedAt})`);
    for (const c of report.catalogs) {
      console.log(`  - ${c.catalog}: lastVerified=${c.lastVerified} | stale=${c.staleCount}`);
      for (const s of c.stale) console.log(`      STALE: ${s.id} (${s.reason})`);
    }
  }
  return report;
}

function runDoctor() {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
  const catalogs = fs.readdirSync(path.join(ROOT_DIR, 'data')).filter((f) => f.endsWith('.json'));
  const directions = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'data', 'directions.json'), 'utf8')).directions.length;
  const modules = fs.readdirSync(path.join(ROOT_DIR, 'modules')).filter((f) => f.endsWith('.md'));
  const recipes = fs.readdirSync(path.join(ROOT_DIR, 'recipes')).filter((f) => f.endsWith('.tsx'));
  const fresh = checkFreshness();
  const browserPath = findBrowser();
  const report = {
    name: pkg.name,
    version: pkg.version,
    nodeVersion: process.versions.node,
    nodeOk: nodeMajor >= 22,
    browserFound: Boolean(browserPath),
    browserPath,
    directionCount: directions,
    catalogCount: catalogs.length,
    moduleCount: modules.length,
    recipeCount: recipes.length,
    staleCatalogItems: fresh.totalStale,
    mcpServerExists: fs.existsSync(path.join(ROOT_DIR, 'mcp', 'server.mjs'))
  };
  console.log(JSON.stringify(report, null, 2));
  if (!report.nodeOk) process.exitCode = 1;
}

async function main() {
  const { flags, positionals } = parseArgs(process.argv.slice(2));
  const cmd = positionals[0];

  if (!cmd || flags.help || cmd === 'help') {
    console.log(HELP);
    return;
  }

  switch (cmd) {
    case 'decide': runDecide(flags); break;
    case 'direct': runDirect(flags); break;
    case 'compose': runCompose(flags); break;
    case 'tokens': runTokens(flags); break;
    case 'plan-pages': runPlanPages(flags); break;
    case 'scaffold': runScaffold(flags); break;
    case 'recipes': runRecipes(flags, positionals.slice(1)); break;
    case 'media-lab': await runMediaLab(flags); break;
    case 'og-gen': await runOgGen(flags); break;
    case 'search-kit': runSearchKit(flags); break;
    case 'indexnow': await runIndexNow(flags); break;
    case 'audit-search': await runAuditSearch(flags); break;
    case 'audit-design': runAuditDesign(flags); break;
    case 'audit-browser': await runAuditBrowser(flags); break;
    case 'compare': runCompare(flags); break;
    case 'ship-check': await runShipCheck(flags); break;
    case 'freshness': runFreshness(flags); break;
    case 'doctor': runDoctor(); break;
    default:
      console.error(`Unknown command: ${cmd}\nRun "huento --help" for usage.`);
      process.exitCode = 2;
  }
}

main().catch((err) => {
  console.error(`huento error: ${err.message}`);
  process.exitCode = 1;
});
