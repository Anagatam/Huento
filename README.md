<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/huento-wordmark-dark.png" />
    <img src="assets/huento-wordmark.png" alt="Huento" height="86" />
  </picture>

  <p>
    <strong>End-to-end React web architecture, budget planning, search visibility, and live browser QA — packaged for every AI coding agent.</strong>
  </p>

  <p>
    <a href="https://github.com/Anagatam/Huento/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Anagatam/Huento/ci.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=CI&color=2563eb" alt="CI status" /></a>
    <a href="https://app.argos-ci.com/Anagatam/Huento"><img src="https://argos-ci.com/badge.svg" alt="Covered by Argos Visual Testing" /></a>
    <a href="https://codecov.io/gh/Anagatam/Huento"><img src="https://img.shields.io/codecov/c/github/Anagatam/Huento?style=flat-square&logo=codecov&logoColor=white&color=f01f7a" alt="Codecov coverage" /></a>
    <a href="https://securityscorecards.dev/viewer/?uri=github.com/Anagatam/Huento"><img src="https://img.shields.io/ossf-scorecard/github.com/Anagatam/Huento?label=OpenSSF%20Scorecard&style=flat-square&logo=openssf&logoColor=white" alt="OpenSSF Scorecard" /></a>
    <a href="https://github.com/Anagatam/Huento/actions/workflows/codeql.yml"><img src="https://img.shields.io/github/actions/workflow/status/Anagatam/Huento/codeql.yml?branch=main&style=flat-square&logo=github&logoColor=white&label=CodeQL&color=6366f1" alt="CodeQL status" /></a>
    <a href="https://github.com/Anagatam/Huento/actions/workflows/visual-qa.yml"><img src="https://img.shields.io/github/actions/workflow/status/Anagatam/Huento/visual-qa.yml?branch=main&style=flat-square&logo=googlechrome&logoColor=white&label=Visual%20QA&color=0891b2" alt="Visual QA status" /></a>
  </p>

  <p>
    <a href="https://github.com/Anagatam/Huento/releases"><img src="https://img.shields.io/github/v/release/Anagatam/Huento?style=flat-square&logo=github&color=0284c7" alt="Latest release" /></a>
    <a href="package.json"><img src="https://img.shields.io/badge/node-%3E%3D22.0.0-16a34a?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node 22+" /></a>
    <a href="package.json"><img src="https://img.shields.io/badge/dependencies-0-0d9488?style=flat-square" alt="Zero runtime dependencies" /></a>
    <a href="mcp/server.mjs"><img src="https://img.shields.io/badge/MCP_tools-13-d97706?style=flat-square&labelColor=111319" alt="13 MCP tools" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/github/license/Anagatam/Huento?style=flat-square&color=7c3aed" alt="MIT License" /></a>
    <a href="https://github.com/sponsors/Anagatam"><img src="https://img.shields.io/badge/Sponsor-Huento-e0633c?style=flat-square&logo=githubsponsors&logoColor=white" alt="Sponsor Huento" /></a>
  </p>
</div>

---

Huento replaces fragmented design prompts and ad-hoc launch checklists with one cohesive, deterministic workflow:

```text
Brief ──► Free vs. Paid Stack ──► Combinatorial Design (>10²²) ──► Tokens & Motion ──► React/TSX
                                                                                          │
         Launch Gate (0–100) ◄── Live Chrome Audit ◄── Google / Bing / LLM / Agentic ◄────┘
```

It runs locally via **Node**, exposes typed **MCP tools**, and ships plain **Markdown phase modules** so any coding agent can execute the entire pipeline without context bloat.

<table>
  <tr>
    <td width="58%"><img src="assets/preview-desktop.jpg" alt="Huento showcase rendered at 1440px in headless Chrome" /></td>
    <td width="42%"><img src="showcase/og-image.png" alt="1200x630 OpenGraph PNG generated offline by huento og-gen" /></td>
  </tr>
  <tr>
    <td><sub>Live <code>1440×900</code> render audited by <code>huento ship-check</code> (100/100 · CLS 0)</sub></td>
    <td><sub><code>1200×630</code> share card generated locally via <code>huento og-gen</code></sub></td>
  </tr>
</table>

---

## Core Pillars

| Pillar | What Huento Actually Ships |
| --- | --- |
| **Stack & Cost Advisor** | `decide` evaluates **14 layers** (frameworks, hosting, UI, motion/3D, DB, auth, CMS, payments, email, analytics, search, media, i18n, AI) across `free`, `lean`, and `scale` tiers — with upgrade triggers, lock-in notes, and 90-day freshness alerts. |
| **Visual System & Composer** | **> 10²² coherent design combinations** (`compose`): `12` header banners, `18` headers (with clearance rules), `960` button systems (`16` styles × `6` shapes × `10` hovers), adaptive **section count**, `12` roles × `8–14` variants, `10` motion profiles (exact `ms`/easing/spring/`prefers-reduced-motion`). Plus **60 React archetypes** (`direct`), **Tailwind v4 `@theme` WCAG 2.2** tokens (`tokens`), **7 TSX recipes**, and `media-lab`. |
| **Search + Agentic Discovery** | Built-in **Google, Microsoft Bing / Copilot, Apple, DuckDuckGo, Yandex, Naver & IndexNow** support alongside **GEO/AEO**: 21 crawlers split into `search`, `user-fetch`, and `training`, plus `sitemap.xml`, `llms.txt`, `llms-full.txt`, **`.well-known/agent.json` (A2A)**, **`.well-known/mcp.json`**, XSS-safe `JSON-LD`, and `1200×630` OG PNG generation (`og-gen`). |
| **Live Launch Gate** | `audit-browser` runs Chrome/Chromium over `--remote-debugging-pipe` across `1440`, `1280`, `768`, `390`, and `320` (+`24px` font zoom), catching **raw-HTML vs. hydrated-DOM JS-gaps**, masked `overflow-x: hidden` clipping, **unloaded webfonts**, **clipped/truncated headings**, hydration errors, broken images, occluded buttons, contrast issues, `LCP`/`CLS`, and interactive flows. `audit-design` also flags leaked `localhost` CSP origins. |

---

## Quick Start

```sh
git clone --depth 1 https://github.com/Anagatam/Huento.git
cd Huento
./install.sh --all
```

Run your first end-to-end flow:

```sh
# 1. Pick React stack + Free vs. Paid architecture
node cli/index.mjs decide --kind saas --budget free --features auth,db,email,analytics

# 2. Select an archetype, compose full button/header/section/footer/motion blueprint & tokens
node cli/index.mjs direct --kind saas --brief "API latency trace debugger" --media ui
node cli/index.mjs compose --kind saas --depth flagship --variants 2 --css-out src/styles/motion.css
node cli/index.mjs tokens --bg "#0f1115" --fg "#f4f3ef" --accent "#e0633c" --out src/styles/tokens.css

# 3. Generate search & LLM discovery files + IndexNow payload
node cli/index.mjs search-kit \
  --origin https://example.com \
  --name "Acme" \
  --summary "Plain one-sentence description." \
  --kind saas \
  --ai-training disallow \
  --routes /,/pricing,/docs \
  --out public

# 4. Run the full static + live Chrome launch gate
node cli/index.mjs ship-check \
  --file showcase/index.html \
  --origin https://huento.com \
  --robots showcase/robots.txt \
  --llms showcase/llms.txt \
  --sitemap showcase/sitemap.xml \
  --steps showcase/steps.json
```

**Requirements:** Node `>=22.0.0` (uses native `fetch` and `node:*` APIs with zero npm dependencies). Local Chrome, Chromium, or Edge is used for `audit-browser`, `media-lab`, and `og-gen` (`CHROME_PATH` supported).

---

## Agent & Editor Integrations

Huento keeps one canonical manifest (`huento.manifest.json`) and generates every adapter from it (`npm run manifests`):

- **Any MCP client** (Cursor, Windsurf, Zed, Antigravity, Claude Desktop, etc.) — run `node mcp/server.mjs` over stdio for **13 typed tools**: `huento_decide`, `huento_direct`, `huento_compose`, `huento_tokens`, `huento_plan_pages`, `huento_search_kit`, `huento_audit_search`, `huento_recipes_list`, `huento_media_lab`, `huento_audit_browser`, `huento_og_gen`, `huento_ship_check`, `huento_freshness`.
- **Symlink installer** — `./install.sh` supports `--claude`, `--codex`, `--agents`, `--cursor`, `--gemini`, `--all`, and `--uninstall`.
- **Marketplace manifests** — `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/`, `gemini-extension.json`, `.cursor/rules/huento.mdc`.
- **Terminal / CI agents** — point at `AGENTS.md` and run `node cli/index.mjs <command>`.
- **Portable ZIP** — grab `huento-2.0.0.zip` + `SHA256SUMS.txt` from [Releases](https://github.com/Anagatam/Huento/releases) or build locally with `npm run pack`.

---

## Command Index

| Stage | Command | Output |
| --- | --- | --- |
| Plan | `decide`, `plan-pages`, `scaffold` | Stack & Free/Paid blueprint, route/RSC map, Next/Astro/Vite/TanStack starters |
| Design | `direct`, `compose`, `tokens`, `recipes`, `media-lab`, `og-gen` | Archetype draw, `>10²²` button/header/section/footer/motion blueprint, Tailwind v4 `@theme`, 7 TSX recipes, color/ratio extraction, `1200×630` PNG |
| Search | `search-kit`, `indexnow`, `audit-search` | `robots.txt`, `sitemap.xml`, `llms.txt`, `JSON-LD`, Bing/Copilot IndexNow, raw-HTML JS-gap check |
| Verify | `audit-design`, `audit-browser`, `compare`, `ship-check` | Source hygiene, live 5-viewport Chrome audit, before/after diff, `0–100` launch gate |
| Ops | `freshness`, `doctor` | 90-day catalog staleness report, local runtime diagnostics |

<details>
<summary>Verified responsive showcase captures (tablet, phone & 320px zoom)</summary>

<p align="left">
  <img src="assets/preview-tablet.jpg" width="44%" alt="Huento showcase at 768x1024" />
  <img src="assets/preview-phone.jpg" width="24%" alt="Huento showcase at 390x844" />
  <img src="assets/preview-narrow.jpg" width="24%" alt="Huento showcase at 320x720 with 24px font scaling" />
</p>

</details>

---

## Security & Open Source

- Zero telemetry, zero API keys, zero automatic background session hooks.
- Browser runs strictly over anonymous stdio pipes (`--remote-debugging-pipe`) — no TCP debug port.
- Preview server binds `127.0.0.1` only with `Host` checks, `realpath` containment, dotfile blocking, and `O_NOFOLLOW`.
- All file writes are atomic and reject symbolic links. See [SECURITY.md](SECURITY.md).

## Support

If Huento helps you ship sharper, faster, search-ready websites, consider sponsoring its maintenance:

[![Sponsor Huento on GitHub](https://img.shields.io/badge/Sponsor-Huento-e0633c?style=flat-square&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/Anagatam)

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © 2026 [Anagatam](https://github.com/Anagatam)
