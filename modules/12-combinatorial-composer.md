# 12 — Combinatorial Design Composer (`huento compose`)

Use `huento compose` whenever designing a new website, landing page, or redesign so no two projects share the same header, buttons, section order, footer, or motion timing.

## When to Run

Run immediately after `decide` and `direct`, and **before** writing page layout components:

```sh
node "<huento>/cli/index.mjs" compose \
  --kind saas \
  --depth flagship \
  --goal convert \
  --brief "Deterministic optimization and forecasting API" \
  --variants 3 \
  --css-out src/styles/motion.css \
  --out .huento/blueprint.md
```

Or call the `huento_compose` MCP tool with the same arguments.

## What `compose` Computes (Millions+ / `> 10^22` Coherent Combinations)

Every axis is chosen deterministically from `data/design-matrix.json` using SHA-256 seeding (`--seed`) or anti-repetition history across consecutive projects:

1. **Header Banner** (`12` variants) — slim dark release bar, live status ribbon, ticker, editorial note, dual utility strip, or clean `none`.
2. **Header Navigation** (`18` variants) — hairline sticky, collapsing logo pill, transparent-to-solid, centered split, brutalist bordered, `Cmd+K` bar, mega-menu, double-rule drafting bar, and explicit **`clearanceRule`** so floating bars never cover headings.
3. **Button System** (`16` styles × `6` shapes × `10` hover micro-interactions = **`960` button combos**) — solid ink, double drafting frame, hard offset shadow, tactile keycap, split icon cell, mono bracketed, underline rail, specular glass, corner ticks, etc. Always derives focus ring, disabled/loading behavior, and `>= 44px` mobile touch target.
4. **Section Count & Order** — adapts to `kind × depth` (`concise` / `standard` / `flagship`), e.g.:
   - Concise portfolio: `3–4` sections
   - Standard SaaS: `8–9` sections
   - Flagship platform: `10–12` sections (`00–10`) with explicit rationale for every role
5. **Per-Section Architectural Variants** (`12` roles × `8–14` variants each) — `hero`, `social-proof`, `problem-contrast`, `features`, `interactive-demo`, `architecture`, `benchmarks-proof`, `pricing`, `faq`, `cta-band`, `footer-banner`, `footer`.
6. **Surfaces, Borders, Spacing, Elevation & Radius** (`10 × 8 × 6 × 6 × 5`) — prevents repeating identical box borders or flat clones.
7. **Animation & Exact Timing System** (`10` motion profiles × `8` transitions × `8` ambient effects) — exact `--huento-dur-*` (`micro`, `ui`, `enter`, `modal`, `hero`), stagger step + max cap, exact `cubic-bezier(...)` curves, Framer Motion spring physics, `IntersectionObserver` trigger, and mandatory `prefers-reduced-motion: reduce` fallback.

## Craft Rules Learned from Real Flagship Sites

- **Turn dry sections into domain-native tools:** Pricing can be an interactive solver/estimator; FAQ can be an executable spec/proof table; comparisons can toggle raw vs. hydrated output.
- **Zero silent font fallback:** Confirm every primary `font-family` declared in CSS actually loads inside `document.fonts` (verified automatically by `audit-browser`).
- **Zero desktop truncation:** Never clip headings, section titles, or table headers with `text-overflow: ellipsis` (`audit-browser` flags `truncated-text`).
- **Floating UI clearance:** Collapsed logo pills, corner toggles, and sticky banners must never overlap body copy on desktop or mobile (`390×844` / `320×720`).
- **Pause off-screen loops & polling:** Gate ambient canvases, tickers, and live sandbox demos behind `IntersectionObserver` — never hammer backend endpoints off-screen.
- **Clean production CSP & agentic discovery:** Strip `localhost` / `127.0.0.1` from production `connect-src` (`audit-design` flags `csp-localhost-leak`), and ship `llms.txt`, `llms-full.txt`, `/.well-known/agent.json`, and `/.well-known/mcp.json` via `search-kit`.
