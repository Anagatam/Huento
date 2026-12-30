import fs from 'node:fs';
import path from 'node:path';
import { CdpBrowser } from './lib/browser.mjs';
import { startStaticServer } from './lib/serve.mjs';
import { extractHtmlSummary } from './lib/html-extract.mjs';
import { safeFetchText, writeBufferSafe, writeFileSafe } from './lib/safety.mjs';

const VIEWPORTS_FULL = [
  { name: 'desktop', width: 1440, height: 900, mobile: false, reducedMotion: false },
  { name: 'laptop', width: 1280, height: 720, mobile: false, reducedMotion: false },
  { name: 'tablet', width: 768, height: 1024, mobile: false, reducedMotion: false },
  { name: 'phone', width: 390, height: 844, mobile: true, reducedMotion: false },
  { name: 'narrow-320', width: 320, height: 720, mobile: true, reducedMotion: true, fontScalePx: 24 }
];

const VIEWPORTS_QUICK = [
  VIEWPORTS_FULL[0],
  VIEWPORTS_FULL[3]
];

const HYDRATION_RE = /hydrat(e|ion)|did not match|text content does not match|server-rendered html/i;

const AUDIT_SCRIPT = `(() => {
  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.opacity || '1') > 0.01;
  };

  const parseRgb = (str) => {
    const m = String(str || '').match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([0-9.]+))?\\)/);
    if (!m) return null;
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
  };

  const lum = ({ r, g, b }) => {
    const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };

  const ratio = (c1, c2) => {
    const l1 = lum(c1), l2 = lum(c2);
    return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
  };

  const effectiveBg = (el) => {
    let cur = el;
    while (cur && cur !== document.documentElement.parentElement) {
      const c = parseRgb(getComputedStyle(cur).backgroundColor);
      if (c && c.a >= 0.85) return c;
      cur = cur.parentElement;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };

  const doc = document.documentElement;
  let overflowPx = Math.max(0, Math.round(doc.scrollWidth - window.innerWidth));

  // Detect elements clipped past the viewport edge even when body/html sets overflow-x: hidden
  const bodyOx = getComputedStyle(document.body).overflowX;
  const htmlOx = getComputedStyle(doc).overflowX;
  if (overflowPx <= 1 && (bodyOx === 'hidden' || bodyOx === 'clip' || htmlOx === 'hidden' || htmlOx === 'clip')) {
    let maxRight = window.innerWidth;
    for (const el of document.querySelectorAll('h1, h2, h3, p, button, a, pre, table')) {
      if (!isVisible(el)) continue;
      // Skip items inside an intentional horizontally scrollable container
      let cur = el.parentElement, inScroller = false;
      while (cur && cur !== document.body) {
        const ox = getComputedStyle(cur).overflowX;
        if ((ox === 'auto' || ox === 'scroll') && cur.scrollWidth > cur.clientWidth + 1) { inScroller = true; break; }
        cur = cur.parentElement;
      }
      if (inScroller) continue;
      const r = el.getBoundingClientRect();
      if (r.right > maxRight + 2) maxRight = r.right;
    }
    overflowPx = Math.max(overflowPx, Math.round(maxRight - window.innerWidth));
  }

  // Broken images
  const brokenImages = [];
  const imgsNoAlt = [];
  for (const img of document.querySelectorAll('img')) {
    if (!img.complete || img.naturalWidth === 0) {
      brokenImages.push(img.getAttribute('src') || '(no src)');
    }
    if (!img.hasAttribute('alt') && img.getAttribute('aria-hidden') !== 'true') {
      imgsNoAlt.push(img.getAttribute('src') || '(no src)');
    }
  }

  // Occluded controls (5-point hit-test on visible viewport buttons/links)
  const occludedControls = [];
  const tinyTapTargets = [];
  const unlabelledControls = [];
  const isTouch = window.innerWidth <= 500;
  const controls = [...document.querySelectorAll('a[href], button, [role="button"], input:not([type="hidden"]), select, textarea')].filter(isVisible);

  for (const el of controls) {
    const r = el.getBoundingClientRect();
    const label = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || el.getAttribute('placeholder') || '').trim();
    const isInput = ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName);
    const hasAssociatedLabel = isInput && el.id && Boolean(document.querySelector('label[for="' + CSS.escape(el.id) + '"]'));
    if (!label && !hasAssociatedLabel && !(el.querySelector('img[alt]:not([alt=""])'))) {
      unlabelledControls.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''));
    }

    if (isTouch && (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') && (r.width < 40 || r.height < 40)) {
      tinyTapTargets.push({ text: label.slice(0, 30), width: Math.round(r.width), height: Math.round(r.height) });
    }

    // Check occlusion only for controls currently within the viewport
    if (r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth && r.width >= 12 && r.height >= 12) {
      const pts = [
        [r.left + r.width / 2, r.top + r.height / 2],
        [r.left + 4, r.top + 4],
        [r.right - 4, r.top + 4],
        [r.left + 4, r.bottom - 4],
        [r.right - 4, r.bottom - 4]
      ];
      let blockedCount = 0;
      for (const [x, y] of pts) {
        const hit = document.elementFromPoint(x, y);
        if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
          blockedCount++;
        }
      }
      if (blockedCount >= 3) {
        occludedControls.push({ text: label.slice(0, 40), tag: el.tagName.toLowerCase(), blockedPoints: blockedCount });
      }
    }
  }

  // Contrast spot check on primary visible text elements
  const lowContrast = [];
  for (const el of document.querySelectorAll('h1, h2, h3, p, a, button')) {
    if (!isVisible(el)) continue;
    const text = (el.textContent || '').trim();
    if (!text || text.length < 2) continue;
    const cs = getComputedStyle(el);
    const fg = parseRgb(cs.color);
    const bg = effectiveBg(el);
    if (!fg || !bg) continue;
    const r = ratio(fg, bg);
    const fontSize = parseFloat(cs.fontSize || '16');
    const isLarge = fontSize >= 24 || (fontSize >= 18.67 && parseInt(cs.fontWeight || '400', 10) >= 700);
    const min = isLarge ? 3.0 : 4.5;
    if (r < min && lowContrast.length < 8) {
      lowContrast.push({ tag: el.tagName.toLowerCase(), text: text.slice(0, 32), ratio: r, required: min });
    }
  }

  // Extract live DOM content for Raw-HTML vs Hydrated-DOM JS-gap diff
  const clone = document.body.cloneNode(true);
  clone.querySelectorAll('script, style, noscript, svg, template').forEach((n) => n.remove());
  const text = (clone.textContent || '').replace(/\\s+/g, ' ').trim();
  const wordCount = text ? text.split(/\\s+/).filter(Boolean).length : 0;
  const headings = [...document.querySelectorAll('h1, h2, h3')].map((h) => ({
    level: Number(h.tagName[1]),
    text: (h.textContent || '').trim()
  })).filter((h) => h.text);
  const linkCount = document.querySelectorAll('a[href]').length;
  const schemaCount = document.querySelectorAll('script[type*="ld+json"]').length;

  // Check declared vs actually loaded webfonts (catches silent fallback like missing Google Font link)
  const genericFonts = new Set(['system-ui', '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'roboto', 'helvetica', 'helvetica neue', 'arial', 'sans-serif', 'serif', 'monospace', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'sfmono-regular', 'menlo', 'monaco', 'consolas', 'liberation mono', 'courier new', 'courier', 'georgia', 'times new roman', 'times', 'inherit', 'initial']);
  const loadedFonts = new Set();
  try {
    for (const f of document.fonts || []) {
      if (f.status === 'loaded') loadedFonts.add(f.family.replace(/^["']|["']$/g, '').trim().toLowerCase());
    }
  } catch {}
  const declaredPrimary = new Set();
  for (const el of document.querySelectorAll('h1, h2, body')) {
    const first = (getComputedStyle(el).fontFamily || '').split(',')[0].replace(/^["']|["']$/g, '').trim();
    if (first && !genericFonts.has(first.toLowerCase())) declaredPrimary.add(first);
  }
  const unloadedFonts = loadedFonts.size > 0
    ? [...declaredPrimary].filter((name) => {
        const lower = name.toLowerCase();
        return ![...loadedFonts].some((lf) => lf === lower || lf.startsWith(lower + ' ') || lower.startsWith(lf + ' '));
      })
    : [];

  // Detect headings, table headers & visible labels unexpectedly clipped/truncated with ellipsis
  const truncatedText = [];
  for (const el of document.querySelectorAll('h1, h2, h3, th, caption, [role="columnheader"]')) {
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'hidden' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 20) {
      truncatedText.push({ tag: el.tagName.toLowerCase(), text: (el.textContent || '').trim().slice(0, 48), scrollWidth: Math.round(el.scrollWidth), clientWidth: Math.round(el.clientWidth) });
    }
  }

  // Layout / DOM stats
  const domNodes = document.querySelectorAll('*').length;
  const scriptCount = document.querySelectorAll('script').length;

  return {
    overflowPx,
    brokenImages,
    imgsNoAlt,
    occludedControls,
    tinyTapTargets,
    unlabelledControls: unlabelledControls.slice(0, 10),
    lowContrast,
    unloadedFonts,
    truncatedText: truncatedText.slice(0, 8),
    hasMain: Boolean(document.querySelector('main')),
    lang: document.documentElement.getAttribute('lang') || '',
    domNodes,
    scriptCount,
    liveContent: { wordCount, headingCount: headings.length, h1Count: headings.filter((h) => h.level === 1).length, headings: headings.slice(0, 15), linkCount, schemaCount }
  };
})()`;

const PERF_OBSERVER_INIT = `(() => {
  window.__huentoPerf = { lcp: null, cls: 0 };
  try {
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      if (entries.length) window.__huentoPerf.lcp = Math.round(entries[entries.length - 1].startTime);
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (!e.hadRecentInput) window.__huentoPerf.cls = Number((window.__huentoPerf.cls + e.value).toFixed(4));
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch {}
})()`;

async function runSteps(page, steps) {
  const results = [];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const [action, selector, arg] = step;
    try {
      if (action === 'click') {
        const ok = await page.eval(`(() => {
          const el = document.querySelector(${JSON.stringify(selector)});
          if (!el) return false;
          el.scrollIntoView({ block: 'center' });
          el.click();
          return true;
        })()`);
        if (!ok) throw new Error(`Selector not found: ${selector}`);
      } else if (action === 'type') {
        const ok = await page.eval(`(() => {
          const el = document.querySelector(${JSON.stringify(selector)});
          if (!el) return false;
          el.focus();
          el.value = ${JSON.stringify(String(arg ?? ''))};
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        })()`);
        if (!ok) throw new Error(`Input not found: ${selector}`);
      } else if (action === 'scroll') {
        const ok = await page.eval(`(() => {
          const el = document.querySelector(${JSON.stringify(selector)});
          if (!el) return false;
          el.scrollIntoView({ block: 'center' });
          return true;
        })()`);
        if (!ok) throw new Error(`Scroll target not found: ${selector}`);
      } else if (action === 'key') {
        const keyName = String(selector || 'Escape');
        await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: keyName });
        await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: keyName });
      } else if (action === 'expect') {
        const check = await page.eval(`(() => {
          const el = document.querySelector(${JSON.stringify(selector)});
          if (!el) return { found: false, text: '' };
          return { found: true, text: (el.textContent || '').trim() };
        })()`);
        if (!check.found) throw new Error(`Expected selector not found: ${selector}`);
        if (arg !== undefined && !check.text.includes(String(arg))) {
          throw new Error(`Expected "${arg}" inside ${selector}, got "${check.text.slice(0, 80)}"`);
        }
      } else {
        throw new Error(`Unknown step action: ${action}`);
      }
      await new Promise((r) => setTimeout(r, 150));
      results.push({ step: i + 1, action, selector, status: 'pass' });
    } catch (err) {
      results.push({ step: i + 1, action, selector, status: 'fail', error: err.message });
      break;
    }
  }
  return results;
}

export async function auditBrowser({
  file = null,
  root = null,
  url = null,
  allowRemote = false,
  quick = false,
  spa = false,
  outDir = '.huento/audit',
  steps = null,
  saveScreenshots = true
} = {}) {
  let server = null;
  let browser = null;
  let targetUrl = url;

  try {
    if (file) {
      const absFile = path.resolve(file);
      const serveRoot = root ? path.resolve(root) : path.dirname(absFile);
      server = await startStaticServer(serveRoot, { spaFallback: spa });
      const rel = path.relative(fs.realpathSync(serveRoot), fs.realpathSync(absFile)).split(path.sep).join('/');
      targetUrl = `${server.origin}/${rel}`;
    } else if (!targetUrl) {
      throw new Error('Provide either --file <index.html> or --url <http://127.0.0.1:PORT>');
    }

    // 1. Fetch RAW HTTP HTML (before JS execution) for live JS-gap diff
    let rawSummary = null;
    try {
      const rawRes = await safeFetchText(targetUrl, { allowPublic: allowRemote });
      rawSummary = extractHtmlSummary(rawRes.body);
    } catch (err) {
      rawSummary = { error: err.message };
    }

    // 2. Launch headless Chrome over --remote-debugging-pipe
    browser = await CdpBrowser.launch();
    const page = await browser.newPage();

    const consoleErrors = [];
    const hydrationWarnings = [];
    const pageErrors = [];
    const failedRequests = [];

    page.on('Runtime.consoleAPICalled', (params) => {
      const text = (params.args || []).map((a) => a.value ?? a.description ?? '').join(' ').trim();
      if (params.type === 'error') {
        consoleErrors.push(text.slice(0, 240));
      }
      if ((params.type === 'error' || params.type === 'warning') && HYDRATION_RE.test(text)) {
        hydrationWarnings.push(text.slice(0, 240));
      }
    });
    page.on('Runtime.exceptionThrown', (params) => {
      const desc = params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'Uncaught exception';
      pageErrors.push(String(desc).slice(0, 240));
    });
    page.on('Network.responseReceived', (params) => {
      const st = params.response?.status || 0;
      const reqUrl = params.response?.url || '';
      if (st >= 400 && !reqUrl.endsWith('/favicon.ico')) {
        failedRequests.push({ status: st, url: reqUrl });
      }
    });

    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: PERF_OBSERVER_INIT });

    const viewports = quick ? VIEWPORTS_QUICK : VIEWPORTS_FULL;
    const views = [];

    for (const vp of viewports) {
      await page.setViewport({ width: vp.width, height: vp.height, mobile: vp.mobile, deviceScaleFactor: 1 });
      await page.setReducedMotion(Boolean(vp.reducedMotion));
      await page.setDefaultFontSize(vp.fontScalePx || 16);
      await page.goto(targetUrl, { waitMs: 450 });

      const metrics = await page.eval(AUDIT_SCRIPT);
      let perf = null;
      if (vp.name === 'desktop') {
        perf = await page.eval('window.__huentoPerf || { lcp: null, cls: 0 }');
      }

      let screenshotPath = null;
      if (saveScreenshots && outDir) {
        const buf = await page.screenshot({ format: 'jpeg', quality: 80 });
        screenshotPath = writeBufferSafe(path.join(outDir, `${vp.name}.jpg`), buf);
      }

      views.push({
        name: vp.name,
        viewport: `${vp.width}x${vp.height}`,
        fontSizePx: vp.fontScalePx || 16,
        reducedMotion: Boolean(vp.reducedMotion),
        screenshot: screenshotPath,
        perf,
        ...metrics
      });
    }

    // 3. Optional interactive steps on desktop
    let stepResults = null;
    if (Array.isArray(steps) && steps.length > 0) {
      await page.setViewport({ width: 1440, height: 900, mobile: false });
      await page.setDefaultFontSize(16);
      await page.setReducedMotion(false);
      await page.goto(targetUrl, { waitMs: 350 });
      stepResults = await runSteps(page, steps);
    }

    await page.close();

    // 4. Compute Live Raw-HTML vs Hydrated-DOM JS-Gap Diff (huge SEO & LLM signal!)
    const desktop = views[0];
    let jsGap = null;
    if (rawSummary && !rawSummary.error && desktop?.liveContent) {
      const rawWords = rawSummary.wordCount;
      const liveWords = desktop.liveContent.wordCount;
      const missingWords = Math.max(0, liveWords - rawWords);
      const hiddenRatio = liveWords > 0 ? Number((missingWords / liveWords).toFixed(2)) : 0;
      const rawHeadings = rawSummary.headings.length;
      const liveHeadings = desktop.liveContent.headingCount;
      const rawSchemas = rawSummary.jsonLdBlocks.filter((b) => b.valid).length;
      const liveSchemas = desktop.liveContent.schemaCount;
      jsGap = {
        rawWords,
        liveWords,
        hiddenWithoutJsWords: missingWords,
        hiddenWithoutJsRatio: hiddenRatio,
        rawHeadings,
        liveHeadings,
        rawSchemas,
        liveSchemas,
        risk: hiddenRatio >= 0.4 || (rawHeadings === 0 && liveHeadings > 0) || (rawSchemas === 0 && liveSchemas > 0)
          ? 'high'
          : hiddenRatio >= 0.15
            ? 'medium'
            : 'low'
      };
    }

    // 5. Evaluate pass/warn/fail findings
    const issues = [];
    const add = (severity, code, message, view = 'all') => issues.push({ severity, code, view, message });

    if (consoleErrors.length) add('fail', 'console-error', `${consoleErrors.length} console error(s): ${consoleErrors[0]}`);
    if (pageErrors.length) add('fail', 'page-exception', `${pageErrors.length} uncaught exception(s): ${pageErrors[0]}`);
    if (hydrationWarnings.length) add('fail', 'hydration-mismatch', `${hydrationWarnings.length} React hydration warning(s): ${hydrationWarnings[0]}`);
    if (failedRequests.length) add('fail', 'failed-network', `${failedRequests.length} failed request(s): ${failedRequests[0].status} ${failedRequests[0].url}`);
    if (jsGap?.risk === 'high') add('fail', 'js-gap-high', `Raw HTML has ${jsGap.rawWords} words vs ${jsGap.liveWords} after JS (${Math.round(jsGap.hiddenWithoutJsRatio * 100)}% hidden without JS). Search & LLM crawlers may miss critical content.`);
    else if (jsGap?.risk === 'medium') add('warn', 'js-gap-medium', `${Math.round(jsGap.hiddenWithoutJsRatio * 100)}% of visible copy requires JavaScript to render.`);

    for (const v of views) {
      if (v.overflowPx > 1) add('fail', 'horizontal-overflow', `Horizontal overflow of ${v.overflowPx}px at ${v.viewport}`, v.name);
      if (v.brokenImages.length) add('fail', 'broken-image', `${v.brokenImages.length} broken image(s): ${v.brokenImages[0]}`, v.name);
      if (v.occludedControls.length) add('fail', 'occluded-control', `${v.occludedControls.length} control(s) occluded by another layer: "${v.occludedControls[0].text}"`, v.name);
      if (v.tinyTapTargets.length) add('warn', 'tiny-tap-target', `${v.tinyTapTargets.length} small mobile button(s) (<40px)`, v.name);
      if (v.lowContrast.length) add('warn', 'low-contrast', `${v.lowContrast.length} low-contrast text sample(s), e.g. "${v.lowContrast[0].text}" (${v.lowContrast[0].ratio}:1 < ${v.lowContrast[0].required}:1)`, v.name);
      if (Array.isArray(v.unloadedFonts) && v.unloadedFonts.length) add('warn', 'unloaded-font', `Declared primary font(s) did not load (silent fallback): ${v.unloadedFonts.join(', ')}`, v.name);
      if (Array.isArray(v.truncatedText) && v.truncatedText.length) add('warn', 'truncated-text', `${v.truncatedText.length} clipped heading/table header(s), e.g. "${v.truncatedText[0].text}"`, v.name);
      if (v.unlabelledControls.length) add('warn', 'unlabelled-control', `${v.unlabelledControls.length} control(s) missing accessible name`, v.name);
      if (!v.hasMain && v.name === 'desktop') add('warn', 'missing-main', 'No <main> landmark found', v.name);
      if (!v.lang && v.name === 'desktop') add('fail', 'missing-lang', 'Missing lang attribute on <html>', v.name);
    }

    if (desktop?.perf?.lcp && desktop.perf.lcp > 2500) {
      add('warn', 'slow-lcp', `LCP is ${desktop.perf.lcp}ms (target <= 2500ms)`, 'desktop');
    }
    if (desktop?.perf?.cls && desktop.perf.cls > 0.1) {
      add('warn', 'high-cls', `CLS is ${desktop.perf.cls} (target <= 0.1)`, 'desktop');
    }
    if (stepResults?.some((s) => s.status === 'fail')) {
      const bad = stepResults.find((s) => s.status === 'fail');
      add('fail', 'interaction-step-failed', `Step ${bad.step} (${bad.action} ${bad.selector}) failed: ${bad.error}`);
    }

    const fails = issues.filter((i) => i.severity === 'fail').length;
    const warns = issues.filter((i) => i.severity === 'warn').length;

    const report = {
      tool: 'huento audit-browser',
      url: targetUrl,
      summary: {
        status: fails > 0 ? 'fail' : (warns > 0 ? 'warn' : 'pass'),
        failures: fails,
        warnings: warns,
        viewportsChecked: views.length,
        lcpMs: desktop?.perf?.lcp ?? null,
        cls: desktop?.perf?.cls ?? 0
      },
      jsGap,
      consoleErrors,
      hydrationWarnings,
      pageErrors,
      failedRequests,
      issues,
      views,
      stepResults
    };

    if (outDir && saveScreenshots) {
      writeFileSafe(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
    }
    return report;
  } finally {
    if (browser) await browser.close();
    if (server) await server.close();
  }
}

export async function runAuditBrowser(flags) {
  let steps = null;
  if (flags.steps) {
    steps = JSON.parse(fs.readFileSync(String(flags.steps), 'utf8'));
  }
  const report = await auditBrowser({
    file: flags.file || null,
    root: flags.root || null,
    url: flags.url || null,
    allowRemote: Boolean(flags['allow-remote']),
    quick: Boolean(flags.quick),
    spa: Boolean(flags.spa),
    outDir: flags.out || '.huento/audit',
    steps,
    saveScreenshots: !flags['no-screenshots']
  });

  if (flags.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`# Huento Live Browser Audit — ${report.summary.status.toUpperCase()}`);
    console.log(`URL: ${report.url}`);
    console.log(`Views: ${report.summary.viewportsChecked} | Failures: ${report.summary.failures} | Warnings: ${report.summary.warnings} | LCP: ${report.summary.lcpMs ?? 'n/a'}ms | CLS: ${report.summary.cls}`);
    if (report.jsGap) {
      console.log(`JS-Gap Diff: raw=${report.jsGap.rawWords}w -> live=${report.jsGap.liveWords}w (risk: ${report.jsGap.risk}, headings ${report.jsGap.rawHeadings}->${report.jsGap.liveHeadings}, schema ${report.jsGap.rawSchemas}->${report.jsGap.liveSchemas})`);
    }
    console.log('');
    for (const i of report.issues) {
      console.log(`[${i.severity.toUpperCase()}] (${i.view}) ${i.code}: ${i.message}`);
    }
    if (report.stepResults) {
      console.log('\nInteraction Steps:');
      for (const s of report.stepResults) {
        console.log(`  [${s.status.toUpperCase()}] #${s.step} ${s.action} ${s.selector}${s.error ? ` — ${s.error}` : ''}`);
      }
    }
  }
  if (report.summary.failures > 0) process.exitCode = 1;
  return report;
}
