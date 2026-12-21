# 05 — React & Modern Web Architecture

Run page architecture planning:

```sh
node "<colopha>/cli/index.mjs" plan-pages --kind <kind> --stack nextjs|astro|vite-react|tanstack-start --out .colopha/pages.json
```

## Framework Conventions
- **Next.js (App Router + TypeScript)**
  - Default every route/section to **Server Components**. Push `'use client'` down to the smallest interactive leaf (forms, dialogs, charts, sliders, motion wrappers).
  - Use `metadata` / `generateMetadata` + `opengraph-image.tsx` + `app/sitemap.ts` + `app/robots.ts`.
  - Keep database/API secrets strictly inside Server Actions, Route Handlers, or server-only modules (`import 'server-only'`).
  - Use `next/image` (explicit `width`/`height` or `fill` + `sizes`, `priority` on the single LCP image) and `next/font`.
- **Astro + React Islands**
  - Emit pure HTML/CSS by default; hydrate React with `client:visible` / `client:idle` / `client:load` only where interaction is needed.
  - Perfect for content, marketing, docs, portfolios, and local sites targeting 100/100 Core Web Vitals and maximum LLM/search crawlability.
- **TanStack Start**
  - Use type-safe route loaders, server functions, and SSR head metadata so public pages render full HTML on first byte.
- **Vite + React**
  - Best for authenticated apps/dashboards. If used for a public SEO page, add SSG/prerendering or recommend Astro/Next.js instead.

## Clean Component & State Architecture
- Store shareable UI state (filters, tabs, sort, selected record, pagination) in **URL search params** — makes views reload-safe and linkable.
- Prefer semantic HTML (`<button>`, `<a href>`, `<dialog>`, `<nav>`, `<main>`, `<fieldset>`) over `div` click handlers.
- Handle **hydration safety**: never render `Date.now()`, `Math.random()`, `window`, or `localStorage` directly during SSR initial render.
- Keep components composable and scoped: avoid giant 800-line monoliths, avoid unnecessary global state libraries when Server Components + URL state + React context suffice.
- Separate **data-fetching**, **domain logic**, and **UI rendering** so loading/empty/error states stay testable.
