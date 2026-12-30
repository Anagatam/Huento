# 13 — Gallery Minimalism, Frameless Art & Sculpted Motion

When a brief calls for a calm, high-trust, flagship aesthetic — *not* a noisy dark dashboard or box-heavy SaaS template — apply these ten universal craft rules. Every rule is brand- and domain-agnostic; derive colors, imagery, and interactive metaphors strictly from the user's own product.

## 1. Tinted-Ink + Open-Canvas Restraint

- Avoid flat `#000`/`#666` pairs and busy multi-gradient card grids.
- Anchor light flagship pages on an untouched `#FFFFFF` (or soft warm-paper) canvas with **one deep tinted ink** (e.g., deep indigo-black `#070528`, charcoal `#111319`, or deep espresso `#1b1412`), muted slate body copy, whisper-faint `1px` hairlines (`6–10%` tinted ink), and **at most one surgical accent color** reserved strictly for live dots, active states, and micro-telemetry.

## 2. Hero Word-Budget & Zero-Chrome Opening

- **Headline (`<h1>`):** Cap at **5–8 words across 2 crisp lines** (`clamp(2.25rem, 3.4vw, 3.6rem)`, weight `700–800`, tight `-0.04em` tracking, `leading-[1.06–1.1]`).
- **Lead sentence:** Cap at **20–26 words across 3 lines** (`max-w-[500px]`). Emphasize **at most 2 key phrases inline in bold primary ink** — no colored gradient words, no highlight pills.
- **Zero eyebrow clutter:** Skip stacked pill badges, version chips, or KPI stat walls above/under the hero headline unless truly mission-critical. Let open space carry authority.

## 3. Frameless Hero Artwork

- Primary generative/interactive visuals (3D orbital spheres, schematics, kinetic typography, particle fields) should **float directly on the open canvas** — **zero enclosing card border, zero tinted box background, zero outer drop shadow**.
- Reserve bordered workspaces strictly for dense interactive sandboxes and multi-node diagrams **below the fold**.

## 4. Hairline Micro-Telemetry Labeling

- Annotate live visuals with tiny (`10–11px`), uppercase, wide-tracked (`+0.12–0.14em`) monospace labels, `1px` phase indicator underlines, and a single 3–4 word live status dot. Never block artwork with chunky floating legend cards.

## 5. Sculpted Track-and-Thumb CTAs (`recipes/TrackCapsuleButton.tsx`)

- Elevate primary hero actions beyond flat rectangles: wrap an elevated inner pill thumb inside a recessed neutral track (`4px` inset padding, soft inner shadow + subtle bottom highlight).
- On hover, smoothly expand the thumb (`500–560ms cubic-bezier(0.22, 1, 0.36, 1)`) to swallow the trailing arrow icon. Pair a solid tinted-ink primary with a crisp pure-white secondary.

## 6. Scroll-Morphing Navigation (`recipes/MorphNavbar.tsx`)

- Open flat and full-width (`~72–76px`, subtle bottom hairline) at `scrollY = 0`.
- Past `40px` scroll, morph smoothly into a **centered translucent floating capsule** (`max-w-[1160px]`, `~60–64px`, `rounded-full`, `backdrop-blur-xl`, whisper-soft negative-spread shadow). Keep **at most 1 filled primary CTA** in the header.
- Keep comfortable top spacing and `scroll-margin-top` so the morphed capsule never clips anchor headlines or mobile text.

## 7. Borderless Metric Strips & Dim-Don't-Hide Filtering

- Do not trap KPI numbers inside repetitive mini-boxes. Align bare bold monospace numerals on one clean horizontal strip separated solely by air and a single top hairline.
- When segmented tabs filter multi-lane architecture or workflow diagrams, **dim inactive lanes (`opacity: 0.22–0.3`)** rather than deleting them so visitors keep the full spatial mental model.

## 8. Whitespace & Breakpoint Hygiene

- Separate major bands with generous open vertical air (`100–160px` desktop) and occasional single-pixel horizontal rules rather than alternating loud colored slabs.
- Never let segmented `rounded-full` pill groups wrap awkwardly into broken 2×2 bubbles on tablet or mobile; switch cleanly to scrollable horizontal chips or stacked tabs.
- Always provide a compact vertical layout or explicit scroll affordance for wide Canvas/SVG diagrams on mobile (`≤ 480px`).

## 9. Dual-Font Functional Split

- Pair **one tight-tracked display/UI sans** (editorial confidence) with **one crisp monospace** reserved strictly for telemetry, numeric KPIs, uppercase eyebrows, version tags, and cryptographic/code identifiers. Verify every declared font actually loads in `document.fonts` (caught automatically by `audit-browser`).

## 10. Synchronized Multi-Phase Ambient Motion

- Replace aimless spinning loops with a calm, readable **state machine** tying canvas motion, hairline phase underlines, status text, and semantic colors together (e.g., `MONITOR → DETECT → ACT → VERIFIED`).
- Always pause off-screen loops via `IntersectionObserver`, respond immediately to direct user interaction (hover expansion, tab lane highlight, triggerable simulation burst), and honor `prefers-reduced-motion: reduce`.
