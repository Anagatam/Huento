<div align="left">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/huento-wordmark-dark.png" />
    <img src="assets/huento-wordmark.png" alt="Huento" height="58" />
  </picture>
</div>

**End-to-end React web architecture, budget planning, search visibility, and live browser QA — packaged for every AI coding agent.**

<sub>v2.0.0 &nbsp;·&nbsp; MIT License &nbsp;·&nbsp; Zero npm runtime dependencies &nbsp;·&nbsp; 17 CLI commands &nbsp;·&nbsp; 12 MCP tools &nbsp;·&nbsp; <a href="https://github.com/sponsors/Anagatam"><strong>Sponsor ♥</strong></a> &nbsp;·&nbsp; <a href="https://github.com/Anagatam/huento/releases">Releases</a></sub>

---

Huento replaces fragmented design prompts and ad-hoc launch checklists with one cohesive, deterministic workflow:

```text
Brief ──► Free vs. Paid Stack ──► Layout Archetype ──► Tailwind v4 Tokens ──► React/TSX Build
                                                                                     │
         Launch Gate (0–100) ◄── Live Chrome Audit ◄── Google / Bing / LLM Search ◄──┘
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
| **Visual System & Recipes** | **60 original React archetypes** (`direct`), **Tailwind v4 `@theme`** + light/dark **WCAG 2.2** contrast tokens (`tokens`), **7 accessible TSX starters** (`recipes`), and an offline image/palette extractor (`media-lab`). |
| **Search + AI Discovery** | Built-in **Google, Microsoft Bing / Copilot, Apple, DuckDuckGo, Yandex, Naver & IndexNow** support alongside **GEO/AEO**: 21 crawlers split into `search`, `user-fetch`, and `training`, plus `sitemap.xml`, `llms.txt`, XSS-safe `JSON-LD`, and `1200×630` OG PNG generation (`og-gen`). |
| **Live Launch Gate** | `audit-browser` runs Chrome/Chromium over `--remote-debugging-pipe` across `1440`, `1280`, `768`, `390`, and `320` (+`24px` font zoom), catching **raw-HTML vs. hydrated-DOM JS-gaps**, masked `overflow-x: hidden` clipping, hydration errors, broken images, occluded buttons, contrast issues, `LCP`/`CLS`, and interactive flows. `ship-check` rolls everything into a single `0–100` pass/fail gate. |

---

## Quick Start

```sh
git clone --depth 1 https://github.com/Anagatam/huento.git
cd huento
./install.sh --all
```

Run your first end-to-end flow:

```sh
# 1. Pick React stack + Free vs. Paid architecture
node cli/index.mjs decide --kind saas --budget free --features auth,db,email,analytics

# 2. Select an archetype + generate Tailwind v4 tokens
node cli/index.mjs direct --kind saas --brief "API latency trace debugger" --media ui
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

- **Any MCP client** (Cursor, Windsurf, Zed, Antigravity, Claude Desktop, etc.) — run `node mcp/server.mjs` over stdio for **12 typed tools**: `huento_decide`, `huento_direct`, `huento_tokens`, `huento_plan_pages`, `huento_search_kit`, `huento_audit_search`, `huento_recipes_list`, `huento_media_lab`, `huento_audit_browser`, `huento_og_gen`, `huento_ship_check`, `huento_freshness`.
- **Symlink installer** — `./install.sh` supports `--claude`, `--codex`, `--agents`, `--cursor`, `--gemini`, `--all`, and `--uninstall`.
- **Marketplace manifests** — `.claude-plugin/`, `.codex-plugin/`, `.agents/plugins/`, `gemini-extension.json`, `.cursor/rules/huento.mdc`.
- **Terminal / CI agents** — point at `AGENTS.md` and run `node cli/index.mjs <command>`.
- **Portable ZIP** — grab `huento-2.0.0.zip` + `SHA256SUMS.txt` from [Releases](https://github.com/Anagatam/huento/releases) or build locally with `npm run pack`.

---

## Command Index

| Stage | Command | Output |
| --- | --- | --- |
| Plan | `decide`, `plan-pages`, `scaffold` | Stack & Free/Paid blueprint, route/RSC map, Next/Astro/Vite/TanStack starters |
| Design | `direct`, `tokens`, `recipes`, `media-lab`, `og-gen` | Archetype draw, Tailwind v4 `@theme` + WCAG math, 7 TSX recipes, color/ratio extraction, `1200×630` PNG |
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

[![Sponsor Anagatam on GitHub](https://img.shields.io/badge/Sponsor-Anagatam-e0633c?style=flat-square&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/Anagatam)

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © 2026 [Anagatam](https://github.com/Anagatam)
