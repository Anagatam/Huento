import path from 'node:path';
import { CdpBrowser } from './lib/browser.mjs';
import { normalizeHex, bestTextOn, mixHex, isDark } from './lib/color.mjs';
import { writeBufferSafe } from './lib/safety.mjs';

function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function generateOgImage({
  title = 'Huento',
  subtitle = 'Start-to-end open-source web studio for coding agents.',
  tag = 'OPEN SOURCE',
  domain = 'huento.com',
  bg = '#0e1015',
  accent = '#e0633c',
  out = 'public/og-image.png'
} = {}) {
  const safeBg = normalizeHex(bg);
  const safeAccent = normalizeHex(accent);
  const fg = bestTextOn(safeBg, ['#f5f4f0', '#111318']).color;
  const muted = mixHex(safeBg, fg, 0.68);
  const dark = isDark(safeBg);
  const panelBg = mixHex(safeBg, dark ? '#ffffff' : '#000000', dark ? 0.04 : 0.03);
  const borderCol = mixHex(safeBg, fg, 0.14);
  const accentText = bestTextOn(safeAccent).color;

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px; height: 630px; overflow: hidden;
    background: ${safeBg}; color: ${fg};
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Helvetica, Arial, sans-serif;
  }
  .canvas {
    width: 1200px; height: 630px;
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 64px 72px;
    background:
      radial-gradient(640px 420px at 96% 8%, ${safeAccent}26 0%, transparent 72%),
      ${safeBg};
    position: relative;
  }
  .top {
    display: flex; align-items: center; justify-content: space-between;
  }
  .brand {
    display: inline-flex; align-items: center; gap: 14px;
    font-size: 28px; font-weight: 700; letter-spacing: -0.03em;
  }
  .mark {
    width: 34px; height: 34px; border-radius: 9px;
    background: ${safeAccent}; color: ${accentText};
    display: grid; place-items: center; font-size: 19px; font-weight: 800;
  }
  .tag {
    font-size: 15px; font-weight: 600; letter-spacing: 0.08em;
    color: ${muted};
    border: 1px solid ${borderCol};
    background: ${panelBg};
    padding: 8px 16px; border-radius: 999px;
  }
  .main { max-width: 980px; }
  h1 {
    font-size: 74px; line-height: 1.04; letter-spacing: -0.035em;
    font-weight: 750; margin-bottom: 24px;
  }
  p {
    font-size: 30px; line-height: 1.38; color: ${muted};
    max-width: 840px; font-weight: 400;
  }
  .footer {
    display: flex; align-items: center; justify-content: space-between;
    border-top: 1px solid ${borderCol}; padding-top: 26px;
    font-size: 22px; color: ${muted};
  }
  .accent-bar {
    display: inline-block; width: 42px; height: 6px;
    border-radius: 3px; background: ${safeAccent}; margin-right: 12px;
    vertical-align: middle;
  }
</style>
</head>
<body>
  <div class="canvas">
    <div class="top">
      <div class="brand"><span class="mark">${escHtml(domain[0]?.toUpperCase() || 'H')}</span>${escHtml((domain.replace(/\..*$/, '') || 'Huento').replace(/^[a-z]/, (c) => c.toUpperCase()))}</div>
      <div class="tag">${escHtml(tag)}</div>
    </div>
    <div class="main">
      <h1>${escHtml(title)}</h1>
      <p>${escHtml(subtitle)}</p>
    </div>
    <div class="footer">
      <div><span class="accent-bar"></span>${escHtml(domain)}</div>
      <div>1200 × 630</div>
    </div>
  </div>
</body>
</html>`;

  const browser = await CdpBrowser.launch();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
    await page.send('Page.setDocumentContent', {
      frameId: (await page.send('Page.getFrameTree')).frameTree.frame.id,
      html
    });
    await new Promise((r) => setTimeout(r, 120));
    const png = await page.screenshot({ format: 'png' });
    const written = writeBufferSafe(path.resolve(out), png);
    await page.close();
    return { tool: 'huento og-gen', width: 1200, height: 630, bytes: png.length, written };
  } finally {
    await browser.close();
  }
}

export async function runOgGen(flags) {
  const res = await generateOgImage({
    title: flags.title || 'Huento',
    subtitle: flags.subtitle || 'Start-to-end open-source web studio for coding agents.',
    tag: flags.tag || 'OPEN SOURCE',
    domain: flags.domain || 'huento.com',
    bg: flags.bg || '#0e1015',
    accent: flags.accent || '#e0633c',
    out: flags.out || 'public/og-image.png'
  });
  console.log(JSON.stringify(res, null, 2));
  return res;
}
