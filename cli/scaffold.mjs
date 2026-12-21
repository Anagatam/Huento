import path from 'node:path';
import { normalizeOrigin, writeFileSafe } from './lib/safety.mjs';

export function buildScaffold({ stack = 'nextjs', name = 'My Site', origin = 'https://example.com' } = {}) {
  const safeOrigin = normalizeOrigin(origin);
  const files = {};

  if (stack === 'nextjs') {
    files['src/app/robots.ts'] = `import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/admin/'] },
      // Keep search & AI citation bots explicitly allowed
      { userAgent: ['Googlebot', 'Bingbot', 'Applebot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot'], allow: '/' },
      // Owner choice for AI training crawlers (change to disallow: '/' to opt out)
      { userAgent: ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended'], allow: '/' }
    ],
    sitemap: '${safeOrigin}/sitemap.xml'
  };
}
`;
    files['src/app/sitemap.ts'] = `import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: '${safeOrigin}/', lastModified: new Date() },
    { url: '${safeOrigin}/pricing', lastModified: new Date() },
    { url: '${safeOrigin}/about', lastModified: new Date() }
  ];
}
`;
    files['src/lib/seo.ts'] = `import type { Metadata } from 'next';

export const SITE = {
  name: ${JSON.stringify(name)},
  origin: ${JSON.stringify(safeOrigin)},
  description: 'Replace with a concise, plain-language summary of what you offer.'
};

export function buildMetadata(opts: { title: string; description: string; path?: string }): Metadata {
  const url = new URL(opts.path || '/', SITE.origin).toString();
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: url },
    openGraph: {
      title: opts.title,
      description: opts.description,
      url,
      siteName: SITE.name,
      type: 'website'
    },
    twitter: {
      card: 'summary_large_image',
      title: opts.title,
      description: opts.description
    }
  };
}
`;
    files['next-headers.example.mjs'] = `// Merge into next.config.mjs headers()
export const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
];
`;
  } else if (stack === 'astro') {
    files['src/layouts/BaseLayout.astro'] = `---
interface Props {
  title: string;
  description: string;
  canonical?: string;
  ogImage?: string;
  schema?: Record<string, unknown>;
}
const {
  title,
  description,
  canonical = new URL(Astro.url.pathname, ${JSON.stringify(safeOrigin)}).toString(),
  ogImage = new URL('/og-image.png', ${JSON.stringify(safeOrigin)}).toString(),
  schema
} = Astro.props;
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={canonical} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content={ogImage} />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    {schema && (
      <script type="application/ld+json" set:html={JSON.stringify(schema).replace(/</g, '\\\\u003c')} />
    )}
  </head>
  <body>
    <header><slot name="header" /></header>
    <main><slot /></main>
    <footer><slot name="footer" /></footer>
  </body>
</html>
`;
  } else if (stack === 'tanstack-start') {
    files['src/lib/seo.ts'] = `export const SITE = {
  name: ${JSON.stringify(name)},
  origin: ${JSON.stringify(safeOrigin)}
};

export function seoHead(opts: { title: string; description: string; path?: string }) {
  const url = new URL(opts.path || '/', SITE.origin).toString();
  return {
    meta: [
      { title: opts.title },
      { name: 'description', content: opts.description },
      { property: 'og:title', content: opts.title },
      { property: 'og:description', content: opts.description },
      { property: 'og:url', content: url },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' }
    ],
    links: [{ rel: 'canonical', href: url }]
  };
}
`;
  } else {
    files['index.html'] = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${name}</title>
    <meta name="description" content="Replace with a concise summary. Note: for public SEO/LLM search, add prerendering or prefer Astro/Next.js." />
    <link rel="canonical" href="${safeOrigin}/" />
    <meta property="og:title" content="${name}" />
    <meta property="og:url" content="${safeOrigin}/" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;
  }

  return { tool: 'colopha scaffold', stack, origin: safeOrigin, files };
}

export function runScaffold(flags) {
  const result = buildScaffold({
    stack: flags.stack || 'nextjs',
    name: flags.name || 'My Site',
    origin: flags.origin || 'https://example.com'
  });
  const written = [];
  if (flags.out && typeof flags.out === 'string') {
    for (const [rel, content] of Object.entries(result.files)) {
      const target = path.join(flags.out, rel);
      writeFileSafe(target, content);
      written.push(target);
    }
  }
  console.log(JSON.stringify({
    tool: result.tool,
    stack: result.stack,
    files: Object.keys(result.files),
    written
  }, null, 2));
  return result;
}
