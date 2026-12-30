import { loadCatalog } from './safety.mjs';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function checkFreshness(now = new Date()) {
  const reports = [];
  for (const name of ['stack-catalog', 'crawlers', 'fonts', 'search-checklist', 'design-matrix']) {
    const catalog = loadCatalog(name);
    const maxDays = Number(catalog.stalenessDays || 90);
    const stale = [];

    const checkEntry = (id, dateStr, url) => {
      if (!dateStr) {
        stale.push({ id, lastVerified: null, ageDays: null, reason: 'missing lastVerified date', docsUrl: url || null });
        return;
      }
      const ts = Date.parse(dateStr);
      if (Number.isNaN(ts)) {
        stale.push({ id, lastVerified: dateStr, ageDays: null, reason: 'invalid ISO date', docsUrl: url || null });
        return;
      }
      const ageDays = Math.floor((now.getTime() - ts) / MS_PER_DAY);
      if (ageDays > maxDays) {
        stale.push({ id, lastVerified: dateStr, ageDays, reason: `older than ${maxDays} days`, docsUrl: url || null });
      }
    };

    checkEntry(`${name} (root)`, catalog.lastVerified, null);

    if (Array.isArray(catalog.layers)) {
      for (const layer of catalog.layers) {
        for (const opt of layer.options || []) {
          checkEntry(`${layer.id}:${opt.id}`, opt.lastVerified, opt.docsUrl);
        }
      }
    }
    if (Array.isArray(catalog.crawlers)) {
      for (const c of catalog.crawlers) {
        checkEntry(`crawler:${c.userAgent}`, c.lastVerified, c.docsUrl);
      }
    }

    reports.push({
      catalog: `${name}.json`,
      stalenessDays: maxDays,
      lastVerified: catalog.lastVerified || null,
      staleCount: stale.length,
      stale
    });
  }

  return {
    checkedAt: now.toISOString().slice(0, 10),
    totalStale: reports.reduce((acc, r) => acc + r.staleCount, 0),
    catalogs: reports
  };
}
