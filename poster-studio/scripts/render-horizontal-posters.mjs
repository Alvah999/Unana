#!/usr/bin/env node
/**
 * UNANA Kidswear — Horizontal 16:9 (1920x1080) Ulaanbaatar Warehouse Clearance Poster Renderer
 * Composites the authentic UNANA paint-splash logo, bold 50% display numerals, and
 * "АГУУЛАХ ЧӨЛӨӨЛӨХ ХУДАЛДАА" Mongolian Cyrillic typography onto all 8 widescreen 16:9 renders.
 * Pass --joy to render only the balloon-and-clouds 50% SALE poster.
 * Pass --joy-set to render the remaining seven 50% SALE posters (joy-h-02 to joy-h-08).
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '/tmp/pw/node_modules/playwright-core');

const WIDTH = 1920;
const HEIGHT = 1080;
const PUBLIC_DIR = fileURLToPath(new URL('../public', import.meta.url));
const OUT_DIR = process.env.OUT_DIR || '/opt/cursor/artifacts';

const POSTERS = [
  {
    code: '01',
    name: 'UB Warehouse Doors 50%',
    file: '/assets/posters/horizontal/ub-wh-h-01-ub-gates.jpg',
    layout: 'top-sky',
    logoBackdrop: 'none',
    numColor: '#FFFFFF',
    numStroke: '#0A3B8F',
    numShadow: 'rgba(8, 38, 102, 0.58)',
    pillBg: '#E01E37',
    pillFg: '#FFFFFF',
    scrim: 'top-blue',
    logoY: 82,
    numY: 256,
    pillY: 398,
  },
  {
    code: '02',
    name: 'UB Cart Rush Aisle 50%',
    file: '/assets/posters/horizontal/ub-wh-h-02-cart-rush.jpg',
    layout: 'top-sky',
    logoBackdrop: 'soft-pill',
    numColor: '#FFFFFF',
    numStroke: '#1044A0',
    numShadow: 'rgba(12, 46, 112, 0.52)',
    pillBg: '#E01E37',
    pillFg: '#FFFFFF',
    scrim: 'top-soft-blue',
    logoY: 82,
    numY: 268,
    pillY: 410,
  },
  {
    code: '03',
    name: 'Giant 50% UB Pallets',
    file: '/assets/posters/horizontal/ub-wh-h-03-giant-50-pallets.jpg',
    layout: 'hero-3d-50',
    logoBackdrop: 'soft-pill',
    pillBg: '#E01E37',
    pillFg: '#FFFFFF',
    logoX: 960,
    logoY: 86,
    logoScale: 0.92,
    pillY: 988,
  },
  {
    code: '04',
    name: 'Isometric UB Warehouse 50%',
    file: '/assets/posters/horizontal/ub-wh-h-04-isometric-ub.jpg',
    layout: 'left-editorial',
    logoBackdrop: 'none',
    numColor: '#D81B32',
    numShadow: 'rgba(180, 20, 42, 0.16)',
    pillBg: '#153A9C',
    pillFg: '#FFFFFF',
    centerX: 430,
  },
  {
    code: '05',
    name: 'Cobalt UB Box Cascade 50%',
    file: '/assets/posters/horizontal/ub-wh-h-05-cobalt-crates.jpg',
    layout: 'top-sky',
    logoBackdrop: 'soft-pill',
    numColor: '#FFFFFF',
    numStroke: '#07246B',
    numShadow: 'rgba(4, 18, 60, 0.65)',
    pillBg: '#FFD233',
    pillFg: '#10214B',
    scrim: 'top-cobalt',
    logoY: 84,
    numY: 268,
    pillY: 412,
  },
  {
    code: '06',
    name: 'Driverless Forklift 50%',
    file: '/assets/posters/horizontal/ub-wh-h-06-forklift-50.jpg',
    layout: 'hero-3d-50',
    logoBackdrop: 'soft-pill',
    pillBg: '#153A9C',
    pillFg: '#FFFFFF',
    logoX: 960,
    logoY: 112,
    logoScale: 1.0,
    pillY: 988,
  },
  {
    code: '07',
    name: 'Clearance Tape Burst 50%',
    file: '/assets/posters/horizontal/ub-wh-h-07-crimson-tape.jpg',
    layout: 'top-sky',
    logoBackdrop: 'soft-pill',
    numColor: '#FFFFFF',
    numStroke: '#6D0712',
    numShadow: 'rgba(65, 4, 10, 0.65)',
    pillBg: '#FFD233',
    pillFg: '#1A1112',
    scrim: 'top-crimson',
    logoY: 84,
    numY: 268,
    pillY: 412,
  },
  {
    code: '08',
    name: 'UB Editorial Warehouse 50%',
    file: '/assets/posters/horizontal/ub-wh-h-08-editorial-ub.jpg',
    layout: 'top-sky',
    logoBackdrop: 'soft-pill',
    numColor: '#133696',
    numStroke: '#FFFFFF',
    numShadow: 'rgba(255, 255, 255, 0.92)',
    pillBg: '#E01E37',
    pillFg: '#FFFFFF',
    scrim: 'top-editorial',
    logoY: 78,
    numY: 256,
    pillY: 398,
  },
];

const JOY_POSTER = {
  file: '/assets/posters/horizontal/joy-h-01-balloon-clouds.jpg',
  layout: 'joy-balloon-clouds',
  pillBg: '#E01E37',
  pillFg: '#FFFDF8',
  logoY: 122,
  logoScale: 1.95,
  pillY: 940,
};

const JOY_DIR = '/assets/posters/horizontal/';
const SOFT_SHADOW = { shadow: 'rgba(20, 28, 48, 0.14)', blur: 18, offsetY: 6 };

const JOY_SET = [
  {
    slug: '02-rainbow-bubbles',
    logo: { y: 112, h: 180 },
    sale: { y: 950, size: 68, pill: '#5B39D6', color: '#FFFDF8' },
  },
  {
    slug: '03-cotton-candy',
    logo: { y: 135, h: 210 },
    sale: { y: 930, size: 70, pill: '#E12263', color: '#FFFDF8' },
  },
  {
    slug: '04-candy-land',
    logo: { y: 165, h: 240 },
    sale: { y: 960, size: 116, color: '#D81B32', ...SOFT_SHADOW },
  },
  {
    slug: '05-balloon-burst-frame',
    logo: { y: 230, h: 220 },
    num: { y: 535, size: 350, color: '#15348F', shadow: 'rgba(20, 44, 128, 0.16)', blur: 24, offsetY: 10 },
    sale: { y: 810, size: 70, pill: '#E01E37', color: '#FFFDF8' },
  },
  {
    slug: '06-gummy-jelly-50',
    logo: { y: 170, h: 240 },
    sale: { y: 885, size: 110, color: '#143C9B', ...SOFT_SHADOW },
  },
  {
    slug: '07-cotton-cloud-sky',
    logo: { y: 160, h: 220 },
    num: { y: 470, size: 380, color: '#FFFFFF', shadow: 'rgba(22, 68, 152, 0.38)', blur: 32, offsetY: 14 },
    sale: { y: 750, size: 72, pill: '#FFD233', color: '#133185' },
  },
  {
    slug: '08-lollipop-carnival-50',
    x: 490,
    logo: { y: 410, h: 320, shadow: 'rgba(0, 0, 0, 0.28)' },
    sale: { y: 710, size: 155, color: '#FFD43B', shadow: 'rgba(7, 20, 72, 0.45)', blur: 24, offsetY: 10 },
  },
].map((p) => ({ ...p, file: `${JOY_DIR}joy-h-${p.slug}.jpg`, layout: 'joy-set' }));

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buildHtml());
    return;
  }
  if (urlPath.startsWith('/assets/')) {
    const fp = path.join(PUBLIC_DIR, urlPath.slice(1));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': ext === '.png' ? 'image/png' : 'image/jpeg' });
      fs.createReadStream(fp).pipe(res);
      return;
    }
  }
  res.writeHead(404);
  res.end('Not found');
});

function buildHtml() {
  return `<!DOCTYPE html>
<html lang="mn">
<head>
<meta charset="UTF-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@700;800&family=Montserrat:wght@800;900&display=swap" rel="stylesheet" />
<style>html,body{margin:0;padding:0;background:#000;}</style>
</head>
<body>
<canvas id="c" width="${WIDTH}" height="${HEIGHT}"></canvas>
<canvas id="sheet" width="2400" height="2960"></canvas>
<script>
const W = ${WIDTH}, H = ${HEIGHT};
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const FONT_DISP = '"Montserrat", "Noto Sans Display", "Inter", sans-serif';
const FONT_UI = '"Manrope", "Inter", "Noto Sans Display", sans-serif';

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load ' + src));
    img.src = src;
  });
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawCover(c, img, dx, dy, dw, dh) {
  const ir = img.width / img.height;
  const dr = dw / dh;
  let rw, rh;
  if (ir > dr) { rh = dh; rw = rh * ir; }
  else { rw = dw; rh = rw / ir; }
  c.drawImage(img, dx + (dw - rw) / 2, dy + (dh - rh) / 2, rw, rh);
}

function drawLogo(logo, cx, cy, scale = 1, backdrop = 'none') {
  const lh = 94 * scale;
  const lw = lh * (logo.width / logo.height);
  ctx.save();
  if (backdrop === 'soft-pill') {
    const pw = lw + 88 * scale;
    const ph = lh + 26 * scale;
    ctx.shadowColor = 'rgba(10, 18, 36, 0.24)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    roundRect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, ph / 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
  } else {
    ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
    ctx.shadowBlur = 18;
  }
  ctx.drawImage(logo, cx - lw / 2, cy - lh / 2, lw, lh);
  ctx.restore();
}

function drawPill(cx, cy, text, bg, fg, fontSize = 36, height = 74, padX = 52) {
  ctx.save();
  ctx.font = '900 ' + fontSize + 'px ' + FONT_DISP;
  const tw = ctx.measureText(text).width;
  const pw = tw + padX * 2;
  ctx.shadowColor = 'rgba(10, 18, 36, 0.34)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, cx - pw / 2, cy - height / 2, pw, height, height / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 2);
  ctx.restore();
}

function drawScrim(kind) {
  if (!kind) return;
  ctx.save();
  if (kind === 'top-blue') {
    const g = ctx.createRadialGradient(W / 2, 220, 40, W / 2, 220, 680);
    g.addColorStop(0, 'rgba(8, 52, 138, 0.45)');
    g.addColorStop(1, 'rgba(8, 52, 138, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 620);
  } else if (kind === 'top-soft-blue') {
    const g = ctx.createRadialGradient(W / 2, 240, 40, W / 2, 240, 720);
    g.addColorStop(0, 'rgba(16, 72, 156, 0.42)');
    g.addColorStop(1, 'rgba(16, 72, 156, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 640);
  } else if (kind === 'top-cobalt') {
    const g = ctx.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, 'rgba(5, 20, 72, 0.50)');
    g.addColorStop(1, 'rgba(5, 20, 72, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 520);
  } else if (kind === 'top-crimson') {
    const g = ctx.createLinearGradient(0, 0, 0, 520);
    g.addColorStop(0, 'rgba(88, 6, 14, 0.46)');
    g.addColorStop(1, 'rgba(88, 6, 14, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 520);
  } else if (kind === 'top-editorial') {
    const g = ctx.createRadialGradient(W / 2, 250, 40, W / 2, 250, 560);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    g.addColorStop(0.55, 'rgba(255, 255, 255, 0.30)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawTracked(text, cx, cy, size, tracking) {
  ctx.font = '800 ' + size + 'px ' + FONT_DISP;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const chars = text.split('');
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (chars.length - 1);
  const capH = ctx.measureText('E').actualBoundingBoxAscent;
  let x = cx - total / 2;
  chars.forEach((ch, i) => {
    ctx.fillText(ch, x, cy + capH / 2);
    x += widths[i] + tracking;
  });
}

function trackedWidth(text, size, tracking) {
  ctx.font = '800 ' + size + 'px ' + FONT_DISP;
  const chars = text.split('');
  return chars.reduce((a, ch) => a + ctx.measureText(ch).width, 0) + tracking * (chars.length - 1);
}

function drawJoySet(cfg, logo) {
  const cx = cfg.x || W / 2;
  const lh = cfg.logo.h;
  const lw = lh * (logo.width / logo.height);
  ctx.save();
  ctx.shadowColor = cfg.logo.shadow || 'rgba(28, 25, 23, 0.12)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.drawImage(logo, cx - lw / 2, cfg.logo.y - lh / 2, lw, lh);
  ctx.restore();

  const drawPlain = (text, s, tracking) => {
    ctx.save();
    ctx.shadowColor = s.shadow;
    ctx.shadowBlur = s.blur;
    ctx.shadowOffsetY = s.offsetY;
    ctx.fillStyle = s.color;
    drawTracked(text, cx, s.y, s.size, Math.round(s.size * tracking));
    ctx.restore();
  };

  if (cfg.num) drawPlain('50%', cfg.num, -0.02);

  const s = cfg.sale;
  if (!s.pill) {
    drawPlain('SALE', s, 0.1);
    return;
  }
  const tracking = Math.round(s.size * 0.16);
  const pw = trackedWidth('SALE', s.size, tracking) + Math.round(s.size * 1.05) * 2;
  const ph = s.size + Math.round(s.size * 0.5) * 2;
  ctx.save();
  ctx.shadowColor = s.pill + '52';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, cx - pw / 2, s.y - ph / 2, pw, ph, ph / 2);
  ctx.fillStyle = s.pill;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = s.color;
  drawTracked('SALE', cx, s.y, s.size, tracking);
  ctx.restore();
}

window.renderPoster = async function (cfg) {
  await document.fonts.load('800 68px Montserrat');
  await document.fonts.ready;
  const [bg, logo] = await Promise.all([
    loadImg(cfg.file),
    loadImg('/assets/unana-logo.png'),
  ]);

  ctx.clearRect(0, 0, W, H);
  if (cfg.layout === 'joy-set') ctx.imageSmoothingQuality = 'high';
  drawCover(ctx, bg, 0, 0, W, H);

  if (cfg.layout === 'top-sky') {
    drawScrim(cfg.scrim);
    drawLogo(logo, W / 2, cfg.logoY, 0.96, cfg.logoBackdrop);

    // Monumental 50%
    ctx.save();
    ctx.font = '900 208px ' + FONT_DISP;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = cfg.numShadow;
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    if (cfg.numStroke) {
      ctx.lineWidth = cfg.numColor === '#133696' ? 16 : 12;
      ctx.strokeStyle = cfg.numStroke;
      ctx.lineJoin = 'round';
      ctx.strokeText('50%', W / 2, cfg.numY);
    }
    ctx.fillStyle = cfg.numColor;
    ctx.fillText('50%', W / 2, cfg.numY);
    ctx.restore();

    drawPill(W / 2, cfg.pillY, 'АГУУЛАХ ЧӨЛӨӨЛӨХ ХУДАЛДАА', cfg.pillBg, cfg.pillFg, 35, 72, 52);
  } else if (cfg.layout === 'hero-3d-50') {
    drawLogo(logo, cfg.logoX, cfg.logoY, cfg.logoScale || 0.96, cfg.logoBackdrop);
    drawPill(W / 2, cfg.pillY, 'АГУУЛАХ ЧӨЛӨӨЛӨХ ХУДАЛДАА', cfg.pillBg, cfg.pillFg, 36, 76, 56);
  } else if (cfg.layout === 'joy-balloon-clouds') {
    const lh = 94 * cfg.logoScale;
    const lw = lh * (logo.width / logo.height);
    ctx.save();
    ctx.shadowColor = 'rgba(28, 25, 23, 0.12)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(logo, W / 2 - lw / 2, cfg.logoY - lh / 2, lw, lh);
    ctx.restore();

    const label = 'SALE';
    const fontSize = 68;
    const tracking = Math.round(fontSize * 0.22);
    ctx.save();
    ctx.font = '800 ' + fontSize + 'px ' + FONT_DISP;
    const chars = label.split('');
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const labelW = widths.reduce((a, b) => a + b, 0) + tracking * (chars.length - 1);
    const pw = labelW + Math.round(fontSize * 1.15) * 2;
    const ph = fontSize + Math.round(fontSize * 0.44) * 2;
    ctx.shadowColor = 'rgba(224, 30, 55, 0.32)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    roundRect(ctx, W / 2 - pw / 2, cfg.pillY - ph / 2, pw, ph, ph / 2);
    ctx.fillStyle = cfg.pillBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = cfg.pillFg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let x = W / 2 - labelW / 2;
    chars.forEach((ch, i) => {
      ctx.fillText(ch, x, cfg.pillY + 3);
      x += widths[i] + tracking;
    });
    ctx.restore();
  } else if (cfg.layout === 'joy-set') {
    drawJoySet(cfg, logo);
  } else if (cfg.layout === 'left-editorial') {
    const cx = cfg.centerX;
    drawLogo(logo, cx, 235, 1.38, 'none');

    // Monumental crimson 50%
    ctx.save();
    ctx.font = '900 250px ' + FONT_DISP;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = cfg.numShadow;
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = cfg.numColor;
    ctx.fillText('50%', cx, 498);
    ctx.restore();

    // Two clean stacked cobalt badges so it fits harmoniously on the left editorial column!
    drawPill(cx, 690, 'АГУУЛАХ ЧӨЛӨӨЛӨХ', cfg.pillBg, cfg.pillFg, 38, 78, 48);
    drawPill(cx, 788, 'ХУДАЛДАА', '#D81B32', '#FFFFFF', 38, 74, 52);

    // Subtle store caption at bottom left
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#334155';
    ctx.font = '800 25px ' + FONT_UI;
    ctx.fillText('Улаанбаатар хот · Хархорум плаза · 8030-0604', cx, 886);
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
};

window.renderContactSheet = async function (dataUrls, titles) {
  const sc = document.getElementById('sheet');
  const sctx = sc.getContext('2d');
  const sw = sc.width, sh = sc.height;
  sctx.fillStyle = '#0F172A';
  sctx.fillRect(0, 0, sw, sh);

  // Header
  sctx.fillStyle = '#FFFFFF';
  sctx.font = '900 48px ' + FONT_DISP;
  sctx.textAlign = 'center';
  sctx.fillText('UNANA — 8 HORIZONTAL 16:9 ULAANBAATAR CLEARANCE POSTERS (1920 × 1080)', sw / 2, 86);

  const cols = 2, rows = 4;
  const padX = 56, padY = 48, topY = 136;
  const cellW = (sw - padX * (cols + 1)) / cols;
  const cellH = cellW * (9 / 16);

  const imgs = await Promise.all(dataUrls.map((u) => loadImg(u)));
  imgs.forEach((img, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = padX + c * (cellW + padX);
    const y = topY + r * (cellH + padY);
    sctx.save();
    sctx.shadowColor = 'rgba(0,0,0,0.45)';
    sctx.shadowBlur = 24;
    roundRect(sctx, x, y, cellW, cellH, 16);
    sctx.clip();
    sctx.drawImage(img, x, y, cellW, cellH);
    sctx.restore();

    sctx.fillStyle = 'rgba(255,255,255,0.85)';
    sctx.font = '700 24px ' + FONT_UI;
    sctx.textAlign = 'left';
    sctx.fillText(titles[idx], x + 6, y + cellH + 30);
  });

  return sc.toDataURL('image/png');
};
</script>
</body>
</html>`;
}

async function main() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/local/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  await page.goto(baseUrl, { waitUntil: 'networkidle' });

  if (process.argv.includes('--joy-set')) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    for (const cfg of JOY_SET) {
      const dataUrl = await page.evaluate((c) => window.renderPoster(c), cfg);
      const buf = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64');
      const outFile = path.join(OUT_DIR, `unana_joy_h_${cfg.slug.replace(/-/g, '_')}.png`);
      fs.writeFileSync(outFile, buf);
      console.log(`Saved ${outFile} (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
    }
    await browser.close();
    server.close();
    return;
  }

  if (process.argv.includes('--joy')) {
    const dataUrl = await page.evaluate((c) => window.renderPoster(c), JOY_POSTER);
    const buf = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64');
    const outFile = process.env.JOY_OUT || path.join(OUT_DIR, 'unana_joy_h_01.png');
    fs.writeFileSync(outFile, buf);
    console.log(`Saved ${outFile} (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
    await browser.close();
    server.close();
    return;
  }

  const dataUrls = [];
  const titles = [];

  for (const cfg of POSTERS) {
    const dataUrl = await page.evaluate((c) => window.renderPoster(c), cfg);
    const buf = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64');
    const outFile = path.join(OUT_DIR, `unana_ub_h_${cfg.code}.png`);
    fs.writeFileSync(outFile, buf);
    console.log(`Saved ${outFile} (${(buf.length / 1024 / 1024).toFixed(2)} MB)`);
    dataUrls.push(dataUrl);
    titles.push(`${cfg.code} · ${cfg.name}`);
  }

  const sheetUrl = await page.evaluate(
    ({ urls, labels }) => window.renderContactSheet(urls, labels),
    { urls: dataUrls, labels: titles }
  );
  const sheetBuf = Buffer.from(sheetUrl.slice('data:image/png;base64,'.length), 'base64');
  const sheetPath = path.join(OUT_DIR, 'unana_ub_h_contact_sheet.png');
  fs.writeFileSync(sheetPath, sheetBuf);
  console.log(`Saved ${sheetPath}`);

  await browser.close();
  server.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
