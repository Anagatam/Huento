# 08 — Traditional Search + LLM / AI Search (SEO + GEO / AEO)

Make every public site simultaneously discoverable, crawlable, and citable across **traditional search engines** (Google, Microsoft Bing, Apple, DuckDuckGo, Yandex, Naver) **and LLM/AI answer engines** (Google AI Overviews/Mode, Microsoft Copilot, ChatGPT Search, Perplexity, Claude web search, Gemini, Apple Intelligence).

Generate starter files and run the auditor:

```sh
node "<colopha>/cli/index.mjs" search-kit \
  --origin https://example.com \
  --name "Brand Name" \
  --summary "Plain one-sentence description of what you offer." \
  --kind saas \
  --ai-training allow|disallow \
  --routes /,/pricing,/about,/docs \
  --out public

node "<colopha>/cli/index.mjs" audit-search \
  --file dist/index.html \
  --origin https://example.com \
  --robots public/robots.txt \
  --llms public/llms.txt
```

## Part A — Traditional Search Engines
1. **Raw HTML First (No Empty SPA Shells):** Serve headings, body copy, pricing, navigation links, canonical URL, and JSON-LD in raw HTTP HTML via SSG/SSR (Next.js or Astro). React SPAs hide content from many crawlers and delay indexing.
2. **Per-Route Metadata:** Unique `<title>` (30–65 chars), meta description (70–160 chars), absolute `<link rel="canonical">`, `lang` on `<html>`, responsive viewport, and zero accidental `noindex`.
3. **Sitemaps & Instant Indexing:**
   - Dynamic `/sitemap.xml` referencing every canonical public route with accurate `lastmod`.
   - **IndexNow** API key file (`/<key>.txt`) for instant URL push to **Microsoft Bing** (which also powers **Microsoft Copilot** & DuckDuckGo index partners), **Yandex**, **Seznam**, and **Naver**.
4. **Internationalization (`hreflang`):** For multi-language/region sites, include reciprocal `hreflang` links + `x-default` and localized URLs.
5. **Social & Rich Preview Cards:** Complete OpenGraph (`og:title`, `og:description`, `og:url`, `og:type`, crisp `og:image` at `1200x630`), X/Twitter Card (`summary_large_image`), favicons, and `site.webmanifest`.
6. **Structured Data (JSON-LD):** Match `@type` strictly to real page content (`Organization`, `WebSite`, `SoftwareApplication`, `Product` + `Offer`, `LocalBusiness`, `Event`, `Article`, `TechArticle`, `FAQPage`, `BreadcrumbList`). Never fake ratings or reviews.
7. **Free vs. Paid Webmaster Setup:**
   - **Free:** Google Search Console, Bing Webmaster Tools (supports 1-click GSC import), IndexNow, Google Business Profile + Apple Business Connect (for local sites).
   - **Paid (optional at scale):** Ahrefs, Semrush, Screaming Frog Pro, DataForSEO.

## Part B — LLM & AI Search (GEO / AEO)
1. **Separate Search/Citation Bots from Training Bots (`data/crawlers.json`):**
   - **Keep Search & User-Fetch bots allowed** if you want citations and traffic: `Googlebot`, `Bingbot`, `Applebot`, `DuckDuckBot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, `Claude-User`, `DuckAssistBot`, `YandexBot`, `Yeti`.
   - **Make an explicit owner decision on Training bots** (`allow` or `disallow`): `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `Bytespider`, `Meta-ExternalAgent`, `Amazonbot`. Note that blocking `Google-Extended` or `Applebot-Extended` opts out of training without blocking regular Google/Apple search.
   - Check CDN/WAF bot-fight rules (e.g., Cloudflare Bot settings) so you don't silently 403 search/citation bots that `robots.txt` allows.
2. **Generate `/llms.txt` (and optional `.md` mirrors for docs):**
   - Concise Markdown index listing the brand summary and direct links to authoritative pages (pricing, specs, docs, API, policies).
   - **Be honest:** `llms.txt` helps AI agents navigate cleanly, but major search/AI engines still rely primarily on clean HTML, structured data, backlinks, and Google/Bing index health.
3. **Entity Clarity & Citability:**
   - State *who, what, where, price + terms, limits, and last updated date* plainly in semantic HTML (`<dl>`, `<table>`, `<article>`, `<time>`).
   - Include real `sameAs` links in `Organization`/`Person` JSON-LD (GitHub, LinkedIn, official docs, etc.).
   - Write direct, verifiable, primary-source facts — never fabricate statistics, awards, or citations to manipulate AI answers.
4. **Track AI Referrals:**
   - Segment referral analytics for `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `claude.ai`, `gemini.google.com`, alongside Google Search Console & Bing Webmaster reports.
