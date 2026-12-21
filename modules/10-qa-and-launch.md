# 10 — QA, Multi-Persona Critique & Launch Gate

Never ship on "the code looks right." Render, inspect, audit, fix, and re-verify.

## 1. Automated Static Checks (Zero-Dependency)
```sh
node "<colopha>/cli/index.mjs" audit-search --file dist/index.html --origin https://example.com --robots public/robots.txt --llms public/llms.txt
node "<colopha>/cli/index.mjs" audit-design --dir src
```

## 2. Live Browser Verification (Playwright / Chromium / Lighthouse)
Against the **real production build** (`next build && next start`, `astro preview`, or `vite preview`), verify:
- **Viewports:** `1440x900`, `1280x720`, `768x1024`, `390x844` (touch), `320x720` (with enlarged default font / 200% zoom).
- **States:** Light & dark themes, loading skeletons, empty states, form error + success, auth logged-out vs. logged-in, `prefers-reduced-motion: reduce`.
- **Zero errors:** No console errors, no React hydration mismatch warnings, no failed network requests (`>= 400`), no broken images, no horizontal overflow.
- **Accessibility:** `axe-core` WCAG 2.2 AA zero critical/serious issues, logical Tab order, visible focus rings, `Escape` closes dialogs/menus and restores focus.
- **Core Web Vitals targets:** `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`, lean per-route JS bundle.

## 3. Four-Lens Critique (Separate Builder From Reviewer)
Inspect the rendered screenshots/flows through four separate roles:
1. **Art Director:** Strongest focal point, negative space, visual variety across sections, photo cropping, zero AI-slop tells.
2. **Copy & UX Editor:** 3-second hero clarity, honest action labels, prices beside terms, helpful errors, zero invented claims.
3. **Search & LLM Auditor:** Raw-HTML vs. JS parity, `robots.txt` search vs. training bots, `sitemap.xml`, IndexNow, `llms.txt`, JSON-LD, `og:image`, and LLM Reader View fact density.
4. **Security & Ops Engineer:** Headers, CSP, no leaked secrets, verified webhook/form protection, working 404 page, backups/monitoring noted.

## 4. Launch Hand-Off Report
Report plainly to the user:
- What passed and was actually verified
- What still uses placeholders or mock data
- Exact manual owner steps left (custom domain DNS, Google Search Console, Bing Webmaster + IndexNow key, live Stripe/Razorpay keys, legal review, commercial hosting tier check)
