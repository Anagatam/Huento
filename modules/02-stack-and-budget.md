# 02 — Stack & Budget Advisor (Free vs. Paid)

Run the deterministic advisor before installing packages:

```sh
node "<colopha>/cli/index.mjs" decide \
  --kind saas \
  --budget free \
  --features auth,db,email,analytics \
  --json
```

## Decision Rules

1. **Choose the right rendering model first (huge SEO + LLM impact):**
   - Public SEO/AI-visible site (`marketing`, `docs`, `editorial`, `portfolio`, `place`, `product`) → **Astro** or **Next.js (App Router)** with SSG/SSR so raw HTTP HTML holds all text, prices, links, and JSON-LD.
   - Marketing site + logged-in app (`saas`, `ecommerce`) → **Next.js** or **TanStack Start** (SSG/SSR on public routes, dynamic shell on `/app`).
   - Strictly private tool (`dashboard`) → **Vite + React**, **Next.js**, or **TanStack Start**.
2. **Respect free-tier commercial limits:**
   - Some hobby hosting plans restrict **commercial use** — call this out explicitly before deployment.
   - Free serverless databases often auto-pause or lack point-in-time recovery — flag upgrading before storing customer revenue data.
3. **Present both paths cleanly:**
   Always show the user:
   - **Recommended choice** for their budget
   - **Free alternative** (and what breaks or hits limits)
   - **Paid upgrade** (and the exact **trigger** to upgrade — don't push paid tools prematurely)
   - **Lock-in note** (data exportability, self-hosting option)
4. **Check freshness:**
   If `decide` emits a `stale` warning (> 90 days since `lastVerified`), verify live vendor pricing, quotas, and commercial licenses before finalizing recommendations.

## Zero-Surprise Cost Discipline
- Open-source frameworks, Tailwind CSS v4, shadcn/ui, Radix/Base UI, Lucide/Phosphor, Fontsource, Better Auth, Drizzle ORM, MDX, and `colopha` itself are **free**.
- Spend money first on: **custom domain** → **commercial hosting (if monetized)** → **reliable backups & transactional email** → **custom domain fonts/photography** (only when brand differentiation matters).
