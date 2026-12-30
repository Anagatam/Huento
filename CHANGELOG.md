# Changelog

## 2.2.0 — 2026-12-30

Gallery Minimalism, Frameless Hero Art & Sculpted Motion Recipes:

- **`modules/13-gallery-minimalism.md`** — 10 universal flagship restraint rules: tinted-ink + pure-white open canvas, 5–8 word hero cap with zero eyebrow clutter, frameless hero artwork, hairline micro-telemetry labeling, sculpted track-and-thumb CTAs, scroll-morphing header capsule, borderless KPI strips, dim-don't-hide tab filtering, breakpoint pill hygiene, and synchronized multi-phase ambient motion.
- **3 new zero-dependency React/TSX recipes** (`10` total in `recipes/`):
  - `TrackCapsuleButton.tsx` (`track-capsule-button`) — recessed track + expanding pill thumb smoothly swallowing trailing arrow (`540ms cubic-bezier(0.22, 1, 0.36, 1)`).
  - `MorphNavbar.tsx` (`morph-navbar`) — flat full-width hairline bar at `scrollY = 0` morphing into a centered translucent floating capsule on scroll.
  - `FlagshipMotion.tsx` (`flagship-motion`) — `ScrollProgress`, `Reveal`, `AnimatedNumber`, and cursor-tracking `SpotlightCard`.
- **Expanded `data/design-matrix.json`:** added `morph-capsule-bar` header (`19`), `sculpted-track-capsule` button system (`17`), `gallery-minimal-white` surface (`11`), and `multi-phase-choreography` motion profile (`11`).

## 2.1.0 — 2026-12-30

Combinatorial Design Composer & Flagship Audit Upgrades:

- **`compose` (`cli/compose.mjs`, `data/design-matrix.json`, MCP `huento_compose`)** — deterministic, seed-reproducible combinatorial design engine with **> 10²² unique coherent combinations** across:
  - `12` header banners + `18` headers (with explicit floating-bar clearance rules)
  - `16` button styles × `6` shapes × `10` hover micro-interactions (`960` button systems + focus/disabled/loading/`>=44px` touch rules)
  - Adaptive **section count planner** (`kind × depth`: `concise`, `standard`, `flagship`) with explicit rationale
  - `12` section roles × `8–14` architectural variants each (`hero`, `social-proof`, `problem-contrast`, `features`, `interactive-demo`, `architecture`, `benchmarks-proof`, `pricing`, `faq`, `cta-band`, `footer-banner`, `footer`)
  - `10` surface systems, `8` border systems, `6` spacing rhythms, `6` elevation models, `5` radius scales
  - `10` motion/timing profiles (exact `ms` durations, `cubic-bezier` curves, Framer spring physics, stagger caps, scroll triggers & `prefers-reduced-motion` CSS vars) + `8` section transitions + `8` ambient effects
  - `--variants 1..8` multi-option mode, `--seed` reproducibility, anti-repetition signature history, and `--css-out` token export.
- **`modules/12-combinatorial-composer.md`** — concise guide covering combinatorial composition and craft safeguards learned from flagship production audits.
- **Agentic Discovery in `search-kit`** — now also generates `llms-full.txt`, `.well-known/agent.json` (A2A Agent Card), and `.well-known/mcp.json` (MCP Manifest).
- **Sharper live & static checks:**
  - `audit-browser`: detects **unloaded declared webfonts** (`unloaded-font`) and **clipped/truncated headings & table headers** (`truncated-text`).
  - `audit-design`: detects **`localhost` / `127.0.0.1` leaked inside CSP `connect-src`** (`csp-localhost-leak`).
- **13 MCP tools** in `mcp/server.mjs` and **18 CLI commands** in `cli/index.mjs`.

## 2.0.0 — 2026-12-21

Complete open-source release with zero runtime dependencies and live headless Chrome verification:

- **60 original React-native visual/UX archetypes** across 8 families (`editorial`, `product-stage`, `spatial-photo`, `technical-ui`, `expressive-type`, `commerce-craft`, `interactive-story`, `operational-desk`).
- **`ship-check`** — unified end-to-end launch gate combining static hygiene, SEO/LLM search, sitemap validation, and live headless Chrome verification with weighted score (`0–100`), blockers list, and JSON/Markdown report.
- **`og-gen`** — offline `1200×630` OpenGraph / social share PNG generator rendered via headless Chrome pipe.
- **`compare`** — regression diff tool comparing two `audit-browser` reports (`--before` vs `--after`) for failures, warnings, LCP, CLS, and JS-gap deltas.
- **`indexnow`** — validator and safe dry-run/submit helper for Microsoft Bing / Copilot, Yandex, Seznam, and Naver instant indexing.
- **`showcase/`** — real standalone Huento landing page with generated `og-image.png`, `robots.txt`, `sitemap.xml`, `llms.txt`, `schema.jsonld`, IndexNow payload, and interactive `steps.json` test flow verified live by `ship-check`.
- **12 MCP tools** in `mcp/server.mjs` (zero-dependency stdio JSON-RPC 2.0).
- **7 synchronized cross-agent manifests** (`Claude Code`, `Codex`, `Agent Marketplace`, `Gemini CLI`, `Cursor`, `MCP example`).

## 1.1.0 — 2026-12-21

- Added `audit-browser` (zero-dep headless Chrome via `--remote-debugging-pipe`, multi-viewport screenshots, `320px` + `24px` font zoom reflow, raw-HTML vs. hydrated-DOM JS-gap diff, console/hydration/network checks, occlusion hit-testing, contrast spot-checks, LCP/CLS, and interactive `--steps`).
- Added `media-lab` offline image inspector & palette extractor.
- Added 7 accessible, reduced-motion-safe React/TSX production recipes (`recipes/`).

## 1.0.0 — 2026-12-21

- Initial release: `decide`, `direct`, `tokens`, `plan-pages`, `scaffold`, `search-kit`, `audit-search`, `audit-design`, `freshness`, `doctor`, 10 progressive-disclosure modules, 6 versioned data catalogs, MCP server, and universal manifests.
