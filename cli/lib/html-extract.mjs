/**
 * Zero-dependency HTML inspector for raw HTTP / static build SEO & LLM/GEO audits.
 * Never executes JavaScript — accurately mirrors what non-JS crawlers and LLM fetchers see.
 */

function decodeEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function parseAttrs(attrString) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrString)) !== null) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractHtmlSummary(html) {
  const raw = String(html || '');

  // Strip comments first
  const noComments = raw.replace(/<!--[\s\S]*?-->/g, ' ');

  const htmlTagMatch = noComments.match(/<html\b([^>]*)>/i);
  const htmlAttrs = htmlTagMatch ? parseAttrs(htmlTagMatch[1]) : {};

  const titleMatch = noComments.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : '';

  const metas = [];
  for (const m of noComments.matchAll(/<meta\b([^>]*)>/gi)) {
    metas.push(parseAttrs(m[1]));
  }

  const links = [];
  for (const m of noComments.matchAll(/<link\b([^>]*)>/gi)) {
    links.push(parseAttrs(m[1]));
  }

  const jsonLdBlocks = [];
  for (const m of noComments.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = parseAttrs(m[1]);
    if ((attrs.type || '').toLowerCase().includes('ld+json')) {
      const text = m[2].trim();
      try {
        jsonLdBlocks.push({ valid: true, data: JSON.parse(text), raw: text });
      } catch (err) {
        jsonLdBlocks.push({ valid: false, error: err.message, raw: text.slice(0, 200) });
      }
    }
  }

  // Extract body without scripts/styles/svgs/templates for accurate readable text & word count
  const bodyMatch = noComments.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const bodyRaw = bodyMatch ? bodyMatch[1] : noComments;
  const cleanedBody = bodyRaw
    .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const headings = [];
  for (const m of cleanedBody.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const text = stripTags(m[2]);
    if (text) headings.push({ level: Number(m[1][1]), text });
  }

  const images = [];
  for (const m of cleanedBody.matchAll(/<img\b([^>]*)>/gi)) {
    const attrs = parseAttrs(m[1]);
    images.push({
      src: attrs.src || '',
      hasAlt: Object.hasOwn(attrs, 'alt'),
      alt: attrs.alt ?? '',
      ariaHidden: attrs['aria-hidden'] === 'true',
      hasDimensions: Boolean(attrs.width && attrs.height)
    });
  }

  const anchors = [];
  for (const m of cleanedBody.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attrs = parseAttrs(m[1]);
    anchors.push({ href: attrs.href || '', text: stripTags(m[2]) });
  }

  const landmarks = {
    main: /<main\b/i.test(cleanedBody),
    header: /<header\b/i.test(cleanedBody),
    nav: /<nav\b/i.test(cleanedBody),
    footer: /<footer\b/i.test(cleanedBody),
    article: /<article\b/i.test(cleanedBody),
    time: /<time\b/i.test(cleanedBody),
    table: /<table\b/i.test(cleanedBody),
    dl: /<dl\b/i.test(cleanedBody)
  };

  const visibleText = stripTags(cleanedBody);
  const words = visibleText ? visibleText.split(/\s+/).filter(Boolean) : [];

  const getMeta = (predicate) => {
    const found = metas.find(predicate);
    return found ? (found.content || '') : '';
  };

  const canonical = (links.find((l) => (l.rel || '').toLowerCase().split(/\s+/).includes('canonical')) || {}).href || '';
  const hreflangs = links
    .filter((l) => (l.rel || '').toLowerCase().split(/\s+/).includes('alternate') && l.hreflang)
    .map((l) => ({ hreflang: l.hreflang, href: l.href || '' }));

  const robotsMeta = getMeta((m) => (m.name || '').toLowerCase() === 'robots');
  const description = getMeta((m) => (m.name || '').toLowerCase() === 'description');
  const viewport = getMeta((m) => (m.name || '').toLowerCase() === 'viewport');
  const author = getMeta((m) => (m.name || '').toLowerCase() === 'author');

  const og = {
    title: getMeta((m) => (m.property || '').toLowerCase() === 'og:title'),
    description: getMeta((m) => (m.property || '').toLowerCase() === 'og:description'),
    image: getMeta((m) => (m.property || '').toLowerCase() === 'og:image'),
    url: getMeta((m) => (m.property || '').toLowerCase() === 'og:url'),
    type: getMeta((m) => (m.property || '').toLowerCase() === 'og:type')
  };

  const twitter = {
    card: getMeta((m) => (m.name || '').toLowerCase() === 'twitter:card'),
    title: getMeta((m) => (m.name || '').toLowerCase() === 'twitter:title'),
    description: getMeta((m) => (m.name || '').toLowerCase() === 'twitter:description'),
    image: getMeta((m) => (m.name || '').toLowerCase() === 'twitter:image')
  };

  const hasSpaRootMount = /<div\b[^>]*id=["'](root|app|__next)["'][^>]*>\s*<\/div>/i.test(bodyRaw);

  return {
    lang: htmlAttrs.lang || '',
    title,
    description,
    viewport,
    robotsMeta,
    author,
    canonical,
    hreflangs,
    og,
    twitter,
    jsonLdBlocks,
    headings,
    images,
    anchors,
    landmarks,
    wordCount: words.length,
    visibleTextSample: visibleText.slice(0, 600),
    hasSpaRootMount,
    llmReaderView: {
      title,
      summary: description || visibleText.slice(0, 220),
      headings: headings.slice(0, 20).map((h) => `${'#'.repeat(h.level)} ${h.text}`),
      schemaTypes: jsonLdBlocks
        .filter((b) => b.valid)
        .flatMap((b) => {
          const items = Array.isArray(b.data?.['@graph']) ? b.data['@graph'] : [b.data];
          return items.map((i) => i?.['@type']).filter(Boolean);
        }),
      keyFactsExcerpt: visibleText.slice(0, 500)
    }
  };
}
