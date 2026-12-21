# 11 — Flagship Visual Craft (Award-Caliber Composition)

When the brief calls for a **flagship launch site, product showcase, or category-defining developer tool** (not a sparse utility page), elevate composition beyond "clean boxes" using these structural principles — never copy another site's text, brand, or palette.

## 1. Bookended Surface Contrast & Atmosphere
- Alternate **calm light canvas** (warm parchment/stone `#f6f4ef`, never harsh `#fff`) with **deep warm dark bookends** (hero, spotlight banner, footer).
- Use **one restrained atmospheric radial glow** derived from the brand accent at focal transitions (hero horizon, flagship banner edge, footer rise) — never rainbow neon blobs on every card.
- Inside light bands, separate crisp cards with **ultra-fine hairline borders + generous whitespace + soft diffused shadow**, never thick stacked borders.

## 2. Adaptive Floating Navigation
- Consider a **centered floating pill header** that detects the surface behind it (`IntersectionObserver` on dark/light section markers) and transitions smoothly between dark translucent glass and frosted light glass with `backdrop-filter: blur`.
- Keep top-level links concise (**3–5 items**), single-line, with one clear primary action (`GitHub`, `Get started`, or `Book`).
- On `390px` phones, collapse cleanly to brand mark + primary pill + accessible `44px` menu toggle.

## 3. Show Diversity Inside a Multi-Voice Hero Stage
- Instead of static bullet lists explaining what the product can build, embed an **interactive segmented preview stage** right above/peeking across the fold.
- Each tab should showcase a **genuinely distinct visual identity** (different palette, type scale, layout geometry, and domain) — built in real semantic HTML/CSS/SVG or sharp high-res captures.
- Ensure clicking tabs uses sufficient `scroll-margin-top` so the stage never tucks beneath a sticky/floating header.

## 4. Single Narrative Thread Across Feature Mockups
- Thread **one coherent fictional or real customer brief** through alternating **50/50 split capability bands** (text + generous whitespace on one side; framed atmospheric UI mockup on the other).
- Reuse the same project name, colors, sample metrics, and product items across every mockup (planner → browser checks → analytics → mobile view) so the entire page reads like a meticulously directed story rather than disconnected clipart.
- Ground mockups with **subtle architectural framing details** (hairline blueprint crosshairs, calibrated surface rings, clean device bezels) — never loud clutter.

## 5. High-Signal Micro-Proof Details
- Use **orthogonally routed hairline connectors** or clean segmented comparison frames when showing Before vs. After.
- Pair crisp **inline status pills** (`Fixed`, `PASS`, `AAA`, `CC BY-SA`) with **monospace tokens** (`1440`, `768`, `390`, `LCP 210ms`, `CLS 0`).
- Close with a **radiant single-line prompt/CTA billboard** flowing cleanly into a grounded dark footer anchored by a bold cropped brand wordmark.
- Keep **all** text in semantic SSR HTML, verify WCAG 2.2 AA contrast in both light and dark sections, honor `prefers-reduced-motion`, and run `ship-check` across all 5 viewports.
