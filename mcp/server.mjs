#!/usr/bin/env node
/**
 * Huento Zero-Dependency MCP Server (stdio JSON-RPC 2.0)
 * Exposes Huento's deterministic planning, token, direction, search-kit,
 * and SEO/LLM-search auditing engines to any MCP-compatible coding agent.
 */
import readline from 'node:readline';
import { decideStack } from '../cli/decide.mjs';
import { selectDirection } from '../cli/direct.mjs';
import { composeDesign } from '../cli/compose.mjs';
import { generateTokens } from '../cli/tokens.mjs';
import { planPages } from '../cli/plan-pages.mjs';
import { buildSearchKit } from '../cli/search-kit.mjs';
import { auditSearchData } from '../cli/audit-search.mjs';
import { auditBrowser } from '../cli/audit-browser.mjs';
import { analyzeMedia } from '../cli/media-lab.mjs';
import { listRecipes } from '../cli/recipes.mjs';
import { runShipCheckData } from '../cli/ship-check.mjs';
import { generateOgImage } from '../cli/og-gen.mjs';
import { checkFreshness } from '../cli/lib/freshness.mjs';

const SERVER_INFO = {
  name: 'huento',
  version: '2.1.0'
};

const TOOLS = [
  {
    name: 'huento_decide',
    description: 'Recommend a React/modern web stack and Free vs. Paid architecture blueprint with upgrade triggers and search setup.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['marketing', 'saas', 'product', 'portfolio', 'ecommerce', 'place', 'docs', 'editorial', 'dashboard'] },
        budget: { type: 'string', enum: ['free', 'lean', 'scale'], default: 'free' },
        features: { type: 'array', items: { type: 'string' }, description: 'e.g. ["auth","db","cms","payments","email","analytics","3d","media","i18n","ai"]' }
      },
      required: ['kind']
    }
  },
  {
    name: 'huento_direct',
    description: 'Select an original anti-slop React art direction with Tailwind v4 pattern, rendering split, motion spec, and font pairing.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string' },
        brief: { type: 'string', description: 'Short non-sensitive description of the site.' },
        media: { type: 'string', enum: ['photo', 'ui', '3d', 'illustration', 'type', 'data', 'none'], default: 'none' },
        seed: { type: 'string' },
        fresh: { type: 'boolean', default: false }
      },
      required: ['kind']
    }
  },
  {
    name: 'huento_compose',
    description: 'Compose a coherent design system from >10^22 combinations: header banner, header + clearance rules, buttons + shape + hover, recommended section count, every section variant, surface/border/spacing/elevation/radius, motion timings (ms + easing + spring + reduced motion), footer banner, footer, and CSS vars.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['marketing', 'saas', 'product', 'portfolio', 'ecommerce', 'place', 'docs', 'editorial', 'dashboard'], default: 'saas' },
        depth: { type: 'string', enum: ['concise', 'standard', 'flagship'], default: 'standard' },
        goal: { type: 'string', default: 'convert' },
        brief: { type: 'string' },
        media: { type: 'string', default: 'ui' },
        seed: { type: 'string' },
        variants: { type: 'integer', minimum: 1, maximum: 8, default: 1 },
        fresh: { type: 'boolean', default: false }
      }
    }
  },
  {
    name: 'huento_tokens',
    description: 'Generate Tailwind v4 @theme + light/dark semantic CSS variables with verified WCAG 2.2 contrast ratios.',
    inputSchema: {
      type: 'object',
      properties: {
        bg: { type: 'string', default: '#0f1115' },
        fg: { type: 'string', default: '#f4f3ef' },
        accent: { type: 'string', default: '#d95d39' },
        fontPreset: { type: 'string', default: 'instrument-editorial' }
      }
    }
  },
  {
    name: 'huento_plan_pages',
    description: 'Plan routes, SSG/SSR/client rendering strategy, section rhythm, schema types, and required UI states.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: { type: 'string' },
        stack: { type: 'string', enum: ['nextjs', 'astro', 'vite-react', 'tanstack-start'], default: 'nextjs' }
      },
      required: ['kind']
    }
  },
  {
    name: 'huento_search_kit',
    description: 'Generate robots.txt (separating search/citation vs. AI training bots), sitemap.xml, llms.txt, JSON-LD, and IndexNow payload.',
    inputSchema: {
      type: 'object',
      properties: {
        origin: { type: 'string', description: 'Canonical origin e.g. https://example.com' },
        name: { type: 'string' },
        summary: { type: 'string' },
        kind: { type: 'string', default: 'marketing' },
        aiTraining: { type: 'string', enum: ['allow', 'disallow'], default: 'allow' },
        routes: { type: 'array', items: { type: 'string' }, default: ['/'] },
        sameAs: { type: 'array', items: { type: 'string' }, default: [] }
      },
      required: ['origin', 'name', 'summary']
    }
  },
  {
    name: 'huento_audit_search',
    description: 'Audit raw HTML, robots.txt, and llms.txt for Google/Bing/IndexNow + LLM/AI Search (GEO/AEO), JS-gap risk, JSON-LD, and OG tags.',
    inputSchema: {
      type: 'object',
      properties: {
        html: { type: 'string' },
        origin: { type: 'string' },
        robotsTxt: { type: 'string' },
        llmsTxt: { type: 'string' }
      },
      required: ['html']
    }
  },
  {
    name: 'huento_recipes_list',
    description: 'List production-ready, accessible, reduced-motion-safe React/TSX component recipes included in Huento.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'huento_media_lab',
    description: 'Inspect local images in offline Chrome: dimensions, aspect ratio, weight, dominant palette colors, and React snippet.',
    inputSchema: {
      type: 'object',
      properties: {
        dir: { type: 'string', description: 'Local folder containing images.' }
      },
      required: ['dir']
    }
  },
  {
    name: 'huento_audit_browser',
    description: 'Run a live headless Chrome audit (1440/1280/768/390/320+zoom) checking raw-HTML vs hydrated JS-gap, console/hydration errors, overflow, occluded buttons, contrast, LCP/CLS, and optional interaction steps.',
    inputSchema: {
      type: 'object',
      properties: {
        file: { type: 'string', description: 'Local HTML file path to serve on 127.0.0.1 and audit.' },
        url: { type: 'string', description: 'Loopback URL to audit (e.g. http://127.0.0.1:3000).' },
        quick: { type: 'boolean', default: true },
        outDir: { type: 'string', default: '.huento/audit' }
      }
    }
  },
  {
    name: 'huento_og_gen',
    description: 'Generate a crisp 1200x630 OpenGraph / social preview PNG locally via headless Chrome.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        subtitle: { type: 'string' },
        tag: { type: 'string' },
        domain: { type: 'string' },
        bg: { type: 'string' },
        accent: { type: 'string' },
        out: { type: 'string', default: 'public/og-image.png' }
      },
      required: ['title']
    }
  },
  {
    name: 'huento_ship_check',
    description: 'Unified launch gate combining static hygiene, SEO/LLM search, sitemap check, and live headless Chrome verification into a 0-100 readiness score.',
    inputSchema: {
      type: 'object',
      properties: {
        file: { type: 'string' },
        srcDir: { type: 'string' },
        origin: { type: 'string' },
        robotsPath: { type: 'string' },
        llmsPath: { type: 'string' },
        sitemapPath: { type: 'string' },
        skipBrowser: { type: 'boolean', default: false },
        quick: { type: 'boolean', default: true }
      }
    }
  },
  {
    name: 'huento_freshness',
    description: 'Check whether stack pricing/tiers and crawler registries are older than 90 days.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  }
];

async function callTool(name, args = {}) {
  switch (name) {
    case 'huento_decide':
      return decideStack(args);
    case 'huento_direct':
      return selectDirection(args);
    case 'huento_compose':
      return composeDesign(args);
    case 'huento_tokens':
      return generateTokens(args);
    case 'huento_plan_pages':
      return planPages(args);
    case 'huento_search_kit':
      return buildSearchKit(args);
    case 'huento_audit_search':
      return auditSearchData(args);
    case 'huento_recipes_list':
      return { recipes: listRecipes() };
    case 'huento_media_lab':
      return analyzeMedia(args.dir);
    case 'huento_audit_browser':
      return auditBrowser({
        file: args.file || null,
        url: args.url || null,
        quick: args.quick !== false,
        outDir: args.outDir || '.huento/audit',
        saveScreenshots: true
      });
    case 'huento_og_gen':
      return generateOgImage(args);
    case 'huento_ship_check':
      return runShipCheckData(args);
    case 'huento_freshness':
      return checkFreshness();
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }

  const { id, method, params } = req;
  // Ignore notifications with no id
  if (id === undefined || id === null) return;

  try {
    if (method === 'initialize') {
      send({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO
        }
      });
    } else if (method === 'ping') {
      send({ jsonrpc: '2.0', id, result: {} });
    } else if (method === 'tools/list') {
      send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    } else if (method === 'tools/call') {
      const toolName = params?.name;
      const toolArgs = params?.arguments || {};
      const data = await callTool(toolName, toolArgs);
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }]
        }
      });
    } else {
      send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        isError: true,
        content: [{ type: 'text', text: err.message }]
      }
    });
  }
});
