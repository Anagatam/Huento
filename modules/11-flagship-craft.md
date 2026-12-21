# 11 — Original High-Craft Composition

When building a flagship launch site, product page, or developer tool, raise visual craft **without mimicking any existing site's layout sequence, color palette, or signature motifs**.

## 1. Pick a Distinct Visual Identity Per Brief
- Derive your surface palette, accent color, and typography from the **product's own domain and audience** — never reuse a famous competitor's signature combination.
- Vary opening geometry across projects: asymmetric editorial splits, bento data grids, interactive sandboxes, typography-led posters, full-bleed photography, or ruled specification ledgers.
- Maintain strict **anti-copying discipline**: study peers strictly for quality bar, spacing comfort, and clarity — invent your own structure, components, copy, and visual language.

## 2. Build Real Interactive Proof (Not Static Fluff)
- Let visitors **manipulate the actual problem** right on the page (e.g., comparing raw HTML vs. JS-only rendering, toggling free vs. paid stack tiers, testing real contrast pairs, filtering a live catalog).
- Keep all interactive state grounded in real, verifiable data and label simulated examples clearly.

## 3. Cohesive Hierarchy, Restraint & Depth
- Limit each viewport band to **one clear job** and **one focal interaction**.
- Create rhythm by changing column proportions (`7/5`, `5/7`, full-width table, compact row) and density rather than repeating identical 3-card boxes.
- Use consistent hairline rules, measured shadows, generous internal padding, and crisp `tabular-nums` alignment for numeric data.

## 4. Responsive & Accessible Finish
- Re-choreograph navigation, grids, tables, and interactive previews deliberately for `390px` phones and `320px` zoomed viewports (`min-width: 0` on grid/flex children, `>= 40px` touch targets).
- Verify WCAG 2.2 AA contrast in every section, honor `prefers-reduced-motion`, keep all core copy in semantic SSR HTML, and pass `huento ship-check`.
