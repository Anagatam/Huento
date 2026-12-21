# Changelog

## 2.0.0 — 2026-12-21

Complete open-source release with zero runtime dependencies and live headless Chrome verification:

- **60 original React-native visual/UX archetypes** across 8 families (`editorial`, `product-stage`, `spatial-photo`, `technical-ui`, `expressive-type`, `commerce-craft`, `interactive-story`, `operational-desk`).
- **`ship-check`** — unified end-to-end launch gate combining static hygiene, SEO/LLM search, sitemap validation, and live headless Chrome verification with weighted score (`0–100`), blockers list, and JSON/Markdown report.
- **`og-gen`** — offline `1200×630` OpenGraph / social share PNG generator rendered via headless Chrome pipe.
- **`compare`** — regression diff tool comparing two `audit-browser` reports (`--before` vs `--after`) for failures, warnings, LCP, CLS, and JS-gap deltas.
- **`indexnow`** — validator and safe dry-run/submit helper for Microsoft Bing / Copilot, Yandex, Seznam, and Naver instant indexing.
- **`showcase/`** — real standalone Colopha landing page with generated `og-image.png`, `robots.txt`, `sitemap.xml`, `llms.txt`, `schema.jsonld`, IndexNow payload, and interactive `steps.json` test flow verified live by `ship-check`.
- **12 MCP tools** in `mcp/server.mjs` (zero-dependency stdio JSON-RPC 2.0).
- **7 synchronized cross-agent manifests** (`Claude Code`, `Codex`, `Agent Marketplace`, `Gemini CLI`, `Cursor`, `MCP example`).

## 1.1.0 — 2026-12-21

- Added `audit-browser` (zero-dep headless Chrome via `--remote-debugging-pipe`, multi-viewport screenshots, `320px` + `24px` font zoom reflow, raw-HTML vs. hydrated-DOM JS-gap diff, console/hydration/network checks, occlusion hit-testing, contrast spot-checks, LCP/CLS, and interactive `--steps`).
- Added `media-lab` offline image inspector & palette extractor.
- Added 7 accessible, reduced-motion-safe React/TSX production recipes (`recipes/`).

## 1.0.0 — 2026-12-21

- Initial release: `decide`, `direct`, `tokens`, `plan-pages`, `scaffold`, `search-kit`, `audit-search`, `audit-design`, `freshness`, `doctor`, 10 progressive-disclosure modules, 6 versioned data catalogs, MCP server, and universal manifests.
