# 03 — Design System, Tokens & Anti-Slop Craft

Run direction + token generation before styling components:

```sh
node "<colopha>/cli/index.mjs" direct --kind <kind> --brief "<summary>" --media photo|ui|3d|illustration|type|data|none --json
node "<colopha>/cli/index.mjs" tokens --bg "#0f1115" --fg "#f4f3ef" --accent "#d95d39" --font-preset bricolage-humanist --out src/styles/tokens.css
```

## Surface & Contrast Discipline
- Derive accent color from the subject's real material, brand, or photography — avoid preset purple/indigo/neon gradients unless the brand owns them.
- Verify **WCAG 2.2 AA** automatically via `tokens.mjs`:
  - Body text: `>= 4.5:1`
  - Large display text (`>= 24px` or `18.67px` bold): `>= 3.0:1`
  - Interactive UI borders/focus rings: `>= 3.0:1`
- Support both light and dark surface scopes (`data-surface="dark|light|accent"`) cleanly via semantic CSS variables rather than scattering raw hex codes.

## Typography
- **Fluid scale** with `clamp()` so headings breathe on `1440px` and stack cleanly at `320px`.
- Limit line length to **55–72ch** for prose and use **`tabular-nums`** for prices, metrics, dates, and tables.
- Self-host WOFF2 fonts (`@fontsource-variable/*` or `next/font`) to avoid third-party latency and CLS.
- Use serif display faces intentionally (editorial, hospitality, monograph, or requested brand identity).
- Keep navigation labels near **15–16px**, normal letter-spacing, never cramped uppercase mono tags.

## Anti-Slop Layout Rules
- **One focal point per viewport:** Don't compete between a huge headline, 4 badges, 3 floating cards, and a busy background.
- **No reflex patterns:** Skip repeated 3-card feature rows, decorative `01 / 02 / 03` counters, eyebrow pills above every H2, glowing status dots, hairline boxes around plain paragraphs, and giant faded footer wordmarks.
- **Rhythm over repetition:** Alternate scale, surface, and visual proof across bands (wide -> tight -> split -> interactive -> table -> calm close).
- **Phone-first re-choreography:** Don't just shrink desktop columns to 1fr. Reorder elements for thumb reach, preserve focal crops (`aspect-[4/5]` or `object-position`), and collapse crowded menus into an accessible drawer/popover with Escape + focus return.
- **Honor `prefers-reduced-motion` and forced/high-contrast colors.**
