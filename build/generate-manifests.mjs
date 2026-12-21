#!/usr/bin/env node
/**
 * Generate cross-agent manifests from colopha.manifest.json (single source of truth).
 * Run: node build/generate-manifests.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, writeFileSafe } from '../cli/lib/safety.mjs';

const checkOnly = process.argv.includes('--check');
const m = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'colopha.manifest.json'), 'utf8'));

const outputs = {
  '.claude-plugin/plugin.json': JSON.stringify({
    name: m.id,
    version: m.version,
    description: m.description,
    author: m.author,
    homepage: m.homepage,
    repository: m.repository,
    license: m.license,
    keywords: m.keywords,
    skills: ['./']
  }, null, 2) + '\n',

  '.claude-plugin/marketplace.json': JSON.stringify({
    name: m.id,
    description: m.description,
    owner: m.author,
    plugins: [
      {
        name: m.id,
        description: m.description,
        version: m.version,
        source: './',
        skills: ['./'],
        author: m.author,
        homepage: m.homepage,
        repository: m.repository,
        license: m.license,
        keywords: m.keywords
      }
    ]
  }, null, 2) + '\n',

  '.codex-plugin/plugin.json': JSON.stringify({
    name: m.id,
    version: m.version,
    description: m.description,
    author: m.author,
    homepage: m.homepage,
    repository: m.repository,
    license: m.license,
    keywords: m.keywords,
    skills: './',
    interface: {
      displayName: m.displayName,
      shortDescription: m.shortDescription,
      longDescription: m.description,
      developerName: m.author.name,
      category: m.category,
      capabilities: [],
      websiteURL: m.homepage,
      defaultPrompt: m.defaultPrompts
    }
  }, null, 2) + '\n',

  '.agents/plugins/marketplace.json': JSON.stringify({
    name: m.id,
    interface: { displayName: m.displayName },
    plugins: [
      {
        name: m.id,
        source: { source: 'url', url: `${m.repository}.git`, ref: 'main' },
        policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
        category: m.category
      }
    ]
  }, null, 2) + '\n',

  'gemini-extension.json': JSON.stringify({
    name: m.id,
    version: m.version,
    description: m.description,
    contextFileName: 'AGENTS.md',
    mcpServers: {
      colopha: {
        command: m.mcpCommand,
        args: m.mcpArgs
      }
    }
  }, null, 2) + '\n',

  '.cursor/rules/colopha.mdc': `---
description: ${m.shortDescription}
alwaysApply: false
---

Follow \`SKILL.md\` and \`AGENTS.md\` in this repository for the 8-phase Colopha workflow:
1. Classify site & extract real proof (\`modules/01-discovery.md\`)
2. Decide React stack & Free vs. Paid blueprint (\`cli/index.mjs decide\`)
3. Pick original anti-slop direction (\`cli/index.mjs direct\`)
4. Generate WCAG-verified Tailwind v4 tokens (\`cli/index.mjs tokens\`)
5. Plan routes, RSC/SSG rendering & UI states (\`cli/index.mjs plan-pages\`)
6. Build components, purposeful motion & optimized assets
7. Generate Google/Bing/IndexNow + LLM/AI search kit (\`cli/index.mjs search-kit\`)
8. Run \`audit-search\`, \`audit-design\`, and browser QA before launch
`,

  'mcp.example.json': JSON.stringify({
    mcpServers: {
      colopha: {
        command: m.mcpCommand,
        args: ['/ABSOLUTE/PATH/TO/colopha/mcp/server.mjs']
      }
    }
  }, null, 2) + '\n'
};

let drifted = 0;
for (const [rel, expected] of Object.entries(outputs)) {
  const full = path.join(ROOT_DIR, rel);
  if (checkOnly) {
    const actual = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
    if (actual !== expected) {
      console.error(`Manifest out of sync: ${rel}`);
      drifted++;
    }
  } else {
    writeFileSafe(full, expected);
    console.log(`Generated ${rel}`);
  }
}

if (checkOnly) {
  if (drifted > 0) {
    console.error(`${drifted} manifest(s) out of sync. Run: node build/generate-manifests.mjs`);
    process.exit(1);
  }
  console.log(`All ${Object.keys(outputs).length} agent manifests are in sync.`);
}
