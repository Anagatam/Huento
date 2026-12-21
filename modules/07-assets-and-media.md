# 07 — Assets, Fonts, Photography & Media Pipeline

Never ship blurry stock filler, mismatched lighting, or external URLs that randomly 404.

## Free vs. Paid Asset Strategy

| Asset Type | Free Path | Paid Upgrade (When Worth It) |
| --- | --- | --- |
| **Photography** | Client's own photos, Wikimedia Commons, Unsplash/Pexels (verify licenses & credit when required) | Bespoke art-directed shoot or commercial stock license for unique product/people imagery |
| **Icons** | Lucide, Phosphor, Tabler (1 consistent stroke family, single color, crisp pixel grid) | Custom bespoke icon set aligned to brand mark geometry |
| **Fonts** | `@fontsource-variable/*` self-hosted Latin/needed subsets (Instrument Sans, Inter, Bricolage Grotesque, Newsreader, Public Sans, Space Grotesk, Fraunces, Figtree, JetBrains Mono) | Commercial foundries (Pangram Pangram, Klim, Dinamo, Grilli Type) for unmistakable identity |
| **Video** | Short muted looping WebM/MP4 (`<= 3 MB`, poster frame required, `playsInline`, `preload="metadata"`) | Mux / Cloudflare Stream / Cloudinary for adaptive HLS streaming & user uploads |
| **Illustrations / AI Media** | Original SVG vector art in code, licensed open illustrations | Paid image/video generation pipelines with unified art direction, palette, and lighting |

## Media Craft Rules
- **Match lighting & ratio:** Keep one coherent color temperature/grade across photos on the same page.
- **Protect the subject across viewports:** Specify `aspect-[...]` + `object-cover` + calibrated `object-position` so heads/products never crop awkwardly at `1440`, `768`, and `390`.
- **Compress & declare size:** Ship AVIF/WebP with responsive `srcset`/`sizes`, explicit `width`/`height` (prevents CLS), `loading="lazy"` below the fold, and `fetchPriority="high"` strictly on the single LCP hero image.
- **Meaningful `alt` text:** Describe what matters in the image for screen readers, Google Image Search, and multimodal/AI crawlers. Mark purely decorative assets `alt=""` + `aria-hidden="true"`.
- **Credit & honesty:** Never present third-party or AI-generated concept renders as real customer photos or delivered client work.
