# Colopha v2.0

**Start-to-end open-source web studio for every coding agent.**

Colopha guides any coding agent (Antigravity, Claude Code, Codex, Cursor, Gemini CLI, Windsurf, Cline, Aider, OpenCode, Pi) through the **entire lifecycle** of modern React websites (**Next.js**, **Astro**, **Vite + React**, **TanStack Start**, **Tailwind CSS v4**):

- **Free vs. Paid Stack & Architecture Advisor** (`decide`) with upgrade triggers, lock-in notes & 90-day freshness checks
- **60 Original React-Native Art Directions** across 8 families (`direct`) with anti-repetition rotation
- **Tailwind v4 `@theme` + Light/Dark Token Engine** (`tokens`) with exact WCAG 2.2 contrast ratios
- **7 Production React/TSX Recipes** (`recipes`): `AccessibleNavbar`, `MotionPrimitives`, `ScrollStage`, `WebGLStage`, `JsonLd`, `ContactForm`, `RateComparisonTable`
- **Offline Image & Palette Lab** (`media-lab`) + **1200×630 OpenGraph PNG Generator** (`og-gen`)
- **Dual Traditional + LLM/AI Search Engine** (`search-kit`, `indexnow`, `audit-search`): Google, Microsoft Bing / Copilot, Apple, DuckDuckGo, Yandex, Naver, IndexNow, explicit **search vs. AI training** bot separation (21 crawlers), `sitemap.xml`, `llms.txt`, JSON-LD, and LLM Reader View
- **Live Headless Chrome Auditor** (`audit-browser`) over `--remote-debugging-pipe` (zero npm deps, no open TCP port): captures `1440`, `1280`, `768`, `390`, `320` (+ `24px` font zoom), diffs **raw HTTP HTML vs. hydrated DOM (JS-gap)**, detects React hydration warnings, console/network errors, broken images, overflow, occluded buttons, contrast, `LCP`/`CLS`, and replays interaction flows
- **Unified Launch Gate** (`ship-check`) producing a `0–100` score, blockers list & JSON/Markdown report + **`compare`** regression diffing
- **Zero runtime dependencies · Zero telemetry · Zero background hooks · MIT Licensed · 12 MCP tools**

![Colopha OpenGraph Preview](showcase/og-image.png)

---

## Quick Start (Node.js 22+)

```sh
# 1. Decide stack & Free vs. Paid architecture
node cli/index.mjs decide --kind saas --budget free --features auth,db,email,analytics

# 2. Pick from 60 original anti-slop archetypes
node cli/index.mjs direct --kind saas --brief "API latency trace debugger" --media ui

# 3. Generate Tailwind v4 @theme tokens + verified WCAG 2.2 contrast
node cli/index.mjs tokens --bg "#0f1115" --fg "#f4f3ef" --accent "#d95d39" --out src/styles/tokens.css

# 4. Plan routes, SSG/SSR/client rendering, sections & UI states
node cli/index.mjs plan-pages --kind saas --stack nextjs --out .colopha/pages.json

# 5. Copy accessible React/TSX production recipes
node cli/index.mjs recipes list
node cli/index.mjs recipes add navbar --out src/components

# 6. Inspect local images & generate 1200x630 OpenGraph PNG
node cli/index.mjs media-lab --dir public/images
node cli/index.mjs og-gen --title "Launch Name" --subtitle "Clear one-line summary." --domain example.com --out public/og-image.png

# 7. Generate Google/Bing/IndexNow + LLM/AI search discovery kit
node cli/index.mjs search-kit --origin https://example.com --name "Brand" --summary "Plain summary." --kind saas --ai-training disallow --routes /,/pricing,/docs --out public
node cli/index.mjs indexnow --payload public/indexnow-payload.json   # dry-run; add --submit after deploy

# 8. One-command Launch Gate (static hygiene + SEO/GEO + sitemap + live Chrome)
node cli/index.mjs ship-check --file showcase/index.html --origin https://colopha.com --robots showcase/robots.txt --llms showcase/llms.txt --sitemap showcase/sitemap.xml --steps showcase/steps.json

# 9. Diff two browser audit runs for regressions
node cli/index.mjs compare --before old/report.json --after new/report.json

# 10. System health & catalog freshness
node cli/index.mjs doctor
node cli/index.mjs freshness
```

---

## Use With Every Agent

- **Symlink install:** `./install.sh --all` (Claude Code, Codex, Agents, Cursor, Gemini CLI)
- **Auto-generated manifests:** `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/`, `gemini-extension.json`, `.cursor/rules/colopha.mdc`, `mcp.example.json`
- **MCP server (12 typed tools):** `node mcp/server.mjs` over stdio JSON-RPC 2.0
- **Any terminal agent / CI:** Follow `AGENTS.md` and run `node cli/index.mjs <command>`

---

## Verification

```sh
npm run manifests   # Regenerate all 7 cross-agent manifests
npm run check       # Manifest sync + freshness + unit + live Chrome + security tests
```

## License

[MIT](LICENSE)
