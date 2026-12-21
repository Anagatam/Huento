import fs from 'node:fs';
import path from 'node:path';
import { CdpBrowser } from './lib/browser.mjs';
import { bestTextOn } from './lib/color.mjs';
import { writeFileSafe } from './lib/safety.mjs';

const IMG_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif']);
const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif'
};

const MAX_FILES = 12;
const MAX_FILE_BYTES = 12 * 1024 * 1024;

export async function analyzeMedia(targetDir) {
  const abs = path.resolve(targetDir);
  const files = fs.readdirSync(abs, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.') && IMG_EXT.has(path.extname(e.name).toLowerCase()))
    .slice(0, MAX_FILES)
    .map((e) => path.join(abs, e.name));

  if (files.length === 0) {
    return { tool: 'colopha media-lab', dir: abs, count: 0, assets: [] };
  }

  let browser;
  try {
    browser = await CdpBrowser.launch();
    const page = await browser.newPage();
    await page.goto('about:blank', { waitMs: 0 });

    const assets = [];
    for (const file of files) {
      const stat = fs.lstatSync(file);
      if (stat.isSymbolicLink() || stat.size > MAX_FILE_BYTES) continue;
      const ext = path.extname(file).toLowerCase();
      const dataUrl = `data:${MIME_BY_EXT[ext]};base64,${fs.readFileSync(file).toString('base64')}`;

      const info = await page.eval(`(async () => {
        const img = new Image();
        img.src = ${JSON.stringify(dataUrl)};
        await img.decode();
        const w = img.naturalWidth, h = img.naturalHeight;
        const canvas = document.createElement('canvas');
        const sw = Math.min(48, w), sh = Math.min(48, h);
        canvas.width = sw; canvas.height = sh;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, sw, sh);
        const data = ctx.getImageData(0, 0, sw, sh).data;
        const buckets = new Map();
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 180) continue;
          const r = Math.round(data[i] / 24) * 24;
          const g = Math.round(data[i + 1] / 24) * 24;
          const b = Math.round(data[i + 2] / 24) * 24;
          const key = [Math.min(255, r), Math.min(255, g), Math.min(255, b)].join(',');
          buckets.set(key, (buckets.get(key) || 0) + 1);
        }
        const top = [...buckets.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([rgb]) => '#' + rgb.split(',').map((n) => Number(n).toString(16).padStart(2, '0')).join(''));
        return { width: w, height: h, dominantColors: top };
      })()`);

      const ratio = Number((info.width / info.height).toFixed(2));
      const orientation = ratio > 1.15 ? 'landscape' : ratio < 0.85 ? 'portrait' : 'square';
      const kb = Math.round(stat.size / 1024);
      const primaryColor = info.dominantColors[0] || '#111318';
      const inkOnPrimary = bestTextOn(primaryColor);

      assets.push({
        file: path.basename(file),
        bytes: stat.size,
        kb,
        width: info.width,
        height: info.height,
        aspectRatio: ratio,
        orientation,
        dominantColors: info.dominantColors,
        suggestedSurface: { fill: primaryColor, ink: inkOnPrimary.color, contrast: inkOnPrimary.ratio },
        weightHint: kb > 500 ? 'heavy (>500KB): compress to AVIF/WebP before launch' : 'ok',
        reactSnippet: `<img src="/images/${path.basename(file)}" alt="Describe subject" width={${info.width}} height={${info.height}} loading="lazy" className="w-full h-auto object-cover" />`
      });
    }

    await page.close();
    return { tool: 'colopha media-lab', dir: abs, count: assets.length, assets };
  } finally {
    if (browser) await browser.close();
  }
}

export async function runMediaLab(flags) {
  const dir = flags.dir || 'public/images';
  const report = await analyzeMedia(String(dir));
  if (flags.out && typeof flags.out === 'string') {
    writeFileSafe(flags.out, JSON.stringify(report, null, 2) + '\n');
  }
  console.log(JSON.stringify(report, null, 2));
  return report;
}
