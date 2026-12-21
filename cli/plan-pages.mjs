import { loadCatalog, writeFileSafe } from './lib/safety.mjs';

const STACK_NOTES = {
  nextjs: {
    routesDir: 'src/app',
    layoutFile: 'src/app/layout.tsx',
    metadataApi: 'export const metadata / generateMetadata() + src/app/opengraph-image.tsx',
    sitemapFile: 'src/app/sitemap.ts',
    robotsFile: 'src/app/robots.ts'
  },
  astro: {
    routesDir: 'src/pages',
    layoutFile: 'src/layouts/BaseLayout.astro',
    metadataApi: 'Static <head> props in BaseLayout.astro + @astrojs/sitemap',
    sitemapFile: 'public/sitemap.xml (or @astrojs/sitemap)',
    robotsFile: 'public/robots.txt'
  },
  'vite-react': {
    routesDir: 'src/routes',
    layoutFile: 'index.html + src/App.tsx',
    metadataApi: 'Static <head> tags; prerender public routes or switch to Astro/Next.js for SEO',
    sitemapFile: 'public/sitemap.xml',
    robotsFile: 'public/robots.txt'
  },
  'tanstack-start': {
    routesDir: 'src/routes',
    layoutFile: 'src/routes/__root.tsx',
    metadataApi: 'Route head() loader returning meta/links/scripts',
    sitemapFile: 'src/routes/sitemap[.]xml.ts',
    robotsFile: 'public/robots.txt'
  }
};

export function planPages({ kind = 'marketing', stack = 'nextjs' } = {}) {
  const archetypes = loadCatalog('archetypes').archetypes;
  const arch = archetypes[kind] || archetypes.marketing;
  const safeKind = archetypes[kind] ? kind : 'marketing';
  const safeStack = STACK_NOTES[stack] ? stack : (arch.preferredStacks?.[0] || 'nextjs');

  return {
    tool: 'colopha plan-pages',
    kind: safeKind,
    label: arch.label,
    stack: safeStack,
    stackConventions: STACK_NOTES[safeStack],
    renderingStrategy: arch.rendering,
    routes: arch.routes.map((route) => ({
      path: route,
      indexable: !['/login', '/app', '/cart', '/checkout'].some((p) => route === p || route.startsWith(p + '/')),
      rendering: route.startsWith('/app') || route === '/checkout' || route === '/cart'
        ? 'dynamic-client-interactive'
        : (safeStack === 'vite-react' ? 'spa-prerender-recommended' : 'ssg-or-ssr-raw-html'),
      requiredStates: route === '/' ? arch.uiStates : ['default', 'loading', 'error']
    })),
    homeSections: arch.homeSections,
    recommendedSchemaTypes: arch.schemaTypes,
    requiredUiStates: arch.uiStates,
    searchDeliverables: safeKind === 'dashboard'
      ? ['Disallow /app in robots.txt', 'X-Robots-Tag: noindex on authenticated routes']
      : ['robots.txt (search vs. training bot policy)', 'sitemap.xml', 'IndexNow key file', 'llms.txt', 'JSON-LD structured data', '1200x630 OG image']
  };
}

export function runPlanPages(flags) {
  const plan = planPages({
    kind: flags.kind || 'marketing',
    stack: flags.stack || 'nextjs'
  });
  if (flags.out && typeof flags.out === 'string') {
    writeFileSafe(flags.out, JSON.stringify(plan, null, 2) + '\n');
  }
  console.log(JSON.stringify(plan, null, 2));
  return plan;
}
