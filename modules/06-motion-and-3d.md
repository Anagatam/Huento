# 06 — Motion, Micro-Interactions & 3D Craft

Motion should **explain a state change or guide attention** — never decorate every paragraph with a bounce.

## Choosing the Right Tool (Free vs. Paid)
1. **CSS first (Free, 0 KB JS):** Transitions, `@starting-style`, `scroll-timeline` / `view-timeline` (with clean non-animated fallback), and native **View Transitions API**.
2. **`motion` (Framer Motion, Free):** Best for React state transitions, `layoutId` shared indicators, tactile spring buttons, drawers, and `AnimatePresence`.
3. **GSAP + `useGSAP` (check commercial license terms):** Best for complex pinned scroll choreography and tightly synced timelines. Always wrap inside `useGSAP(..., { scope })` so React Strict Mode & route unmounts clean up cleanly.
4. **React Three Fiber / Three.js (Free):** Only when 3D genuinely demonstrates the product or spatial concept.
5. **Rive / Spline (Free + Paid Pro):** Designer-authored interactive state machines and lightweight product embeds.

## Hard Performance & Accessibility Rules
- Animate **`transform`, `opacity`, and `clip-path`** only — avoid animating `top`, `left`, `width`, `height`, `box-shadow`, or giant `filter: blur()` on scroll.
- Wrap every animation system in **`prefers-reduced-motion: reduce`**: jump directly to the readable final state with zero essential info hidden.
- **Keep critical text and controls stationary and readable** during scroll pins; never trap keyboard focus or hijack vertical scrolling on mobile touch devices.
- **WebGL / 3D Governor:**
  - Always ship a **crisp static poster image** first so LCP doesn't wait for Three.js.
  - Dynamically import the 3D scene (`React.lazy` / `next/dynamic({ ssr: false })`).
  - Cap `dpr={[1, 2]}`, pause rendering when off-screen (`IntersectionObserver`), dispose geometries/textures on unmount, and downgrade/swap to the still image on low-GPU or WebGL-context-loss devices.
- **Micro-interaction polish:** Match the gesture to the control's meaning (press feedback, subtle icon reveal, smooth shared tab underline, copy-confirmed swap) — keep feedback under **180–250ms** on dashboards.
