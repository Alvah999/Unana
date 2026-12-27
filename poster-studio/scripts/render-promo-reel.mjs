#!/usr/bin/env node
/**
 * UNANA Kidswear — Ulaanbaatar Warehouse Clearance 9:16 Promo Reel Renderer
 * Renders 720 deterministic frames (24.0s @ 30fps, 1080x1920) via headless Chrome Canvas 2D
 * and pipes directly into FFmpeg with our beat-synced 125 BPM commercial soundtrack.
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/tmp/pw/node_modules/playwright-core');

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const TOTAL_FRAMES = 720; // exact 24.000s

const PROJECT_ROOT = '/workspace/poster-studio';
const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');
const CROPPED_DIR = '/tmp/unana_reel/products';
const AUDIO_PATH = '/tmp/unana_reel/soundtrack.m4a';
const OUTPUT_PATH = '/opt/cursor/artifacts/unana_promo_reel_9x16.mp4';
const PREVIEW_DIR = '/tmp/unana_reel/key_frames';

fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
fs.mkdirSync(PREVIEW_DIR, { recursive: true });

// Lightweight local static server so headless Chrome loads all local images with zero CORS taint
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buildHtml());
    return;
  }

  let filePath = null;
  if (urlPath.startsWith('/cropped/')) {
    filePath = path.join(CROPPED_DIR, urlPath.slice('/cropped/'.length));
  } else if (urlPath.startsWith('/assets/')) {
    filePath = path.join(PUBLIC_DIR, urlPath.slice(1));
  }

  if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.jpg' || ext === '.jpeg'
          ? 'image/jpeg'
          : ext === '.webp'
            ? 'image/webp'
            : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(filePath).pipe(res);
    return;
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
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@600;700;800&family=Montserrat:wght@700;800;900&display=swap" rel="stylesheet" />
<style>
  html, body { margin: 0; padding: 0; background: #000; overflow: hidden; }
  canvas { display: block; width: 1080px; height: 1920px; }
</style>
</head>
<body>
<canvas id="c" width="1080" height="1920"></canvas>
<script>
const W = 1080, H = 1920, FPS = 30, TOTAL = 720;
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d', { alpha: false });

const ASSETS = {
  logo: '/assets/unana-logo.png',
  ubGates: '/assets/posters/ub-wh-01-ub-gates.jpg',
  ubCart: '/assets/posters/ub-wh-02-cart-rush.jpg',
  ubPallet: '/assets/posters/ub-wh-03-giant-50-pallets.jpg',
  ubForklift: '/assets/posters/ub-wh-06-forklift-50.jpg',
  ubSnow: '/assets/posters/ub-wh-04-isometric-ub.jpg',
  ubEditorial: '/assets/posters/ub-wh-08-editorial-ub.jpg',
  burgundy: '/assets/products/product-burgundy-studio.jpg',
  colorblock: '/assets/products/product-puffer-colorblock.jpg',
  blackPlaid: '/assets/products/product-puffer-black-plaid.jpg',
  pinkStudio: '/assets/products/product-pink-studio.jpg',
  lavenderStudio: '/assets/products/product-lavender-studio.jpg',
  storeRacks: '/assets/products/IMG_0794.jpeg',
  collaredTrio: '/cropped/collared-trio.jpg',
  collaredPink: '/cropped/collared-pink.jpg',
  collaredGrey: '/cropped/collared-grey.jpg',
  collaredCream: '/cropped/collared-cream.jpg',
  lavenderDaisy: '/cropped/lavender-daisy.jpg',
};

const IMGS = {};
const FONT_DISPLAY = '"Montserrat", "Noto Sans Display", "Inter", sans-serif';
const FONT_UI = '"Manrope", "Inter", "Noto Sans Display", sans-serif';

window.initAssets = async function () {
  await Promise.all(
    Object.entries(ASSETS).map(([key, src]) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => { IMGS[key] = img; resolve(); };
        img.onerror = (e) => reject(new Error('Failed to load ' + src));
        img.src = src;
      })
    )
  );
  await document.fonts.ready;
  // Warm font metrics
  ctx.font = '900 80px ' + FONT_DISPLAY;
  ctx.fillText('ӨҮөү 50%', -500, -500);
  ctx.font = '800 40px ' + FONT_UI;
  ctx.fillText('АГУУЛАХ ЧӨЛӨӨЛӨХ', -500, -500);
  return true;
};

// Easing helpers
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeOutQuart = (t) => 1 - Math.pow(1 - clamp(t), 4);
const easeInOutCubic = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const easeOutBack = (t, s = 1.55) => {
  t = clamp(t);
  return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
};
// Beat pulse synced to 125 BPM (beat = 0.48s)
function beatPulse(sec) {
  const phase = (sec % 0.48) / 0.48;
  return Math.exp(-phase * 7.5);
}

// Drawing helpers
function roundRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCover(img, dx, dy, dw, dh, zoom = 1, panX = 0, panY = 0) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  const ir = img.width / img.height;
  const dr = dw / dh;
  let rw, rh;
  if (ir > dr) {
    rh = dh * zoom;
    rw = rh * ir;
  } else {
    rw = dw * zoom;
    rh = rw / ir;
  }
  const ox = dx + (dw - rw) / 2 + panX;
  const oy = dy + (dh - rh) / 2 + panY;
  ctx.drawImage(img, ox, oy, rw, rh);
  ctx.restore();
}

function drawPill(cx, cy, text, opts = {}) {
  const {
    font = '800 32px ' + FONT_UI,
    bg = '#E01E37',
    fg = '#FFFFFF',
    padX = 36,
    padY = 18,
    radius = 999,
    border = null,
    shadow = 'rgba(0,0,0,0.28)',
    alpha = 1,
    scale = 1,
    dot = false,
  } = opts;

  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.font = font;
  const m = ctx.measureText(text);
  const dotSpace = dot ? 30 : 0;
  const pw = m.width + padX * 2 + dotSpace;
  const ph = (opts.height || 66);
  const r = Math.min(radius, ph / 2);

  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
  }
  roundRectPath(-pw / 2, -ph / 2, pw, ph, r);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  if (border) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = border;
    ctx.stroke();
  }

  if (dot) {
    ctx.beginPath();
    ctx.arc(-pw / 2 + padX + 8, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = opts.dotColor || '#FFE566';
    ctx.fill();
  }

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, dotSpace / 2, 2);
  ctx.restore();
}

function drawLogoHeader(sec, darkBackdrop = true, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const logo = IMGS.logo;
  // Subtle clean pill behind logo so the colorful paint-splash UNANA logo pops crisply on any background
  const pillW = 310, pillH = 100;
  const px = W / 2 - pillW / 2, py = 96;
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundRectPath(px, py, pillW, pillH, 50);
  ctx.fillStyle = darkBackdrop ? 'rgba(255,255,255,0.94)' : 'rgba(255,255,255,0.98)';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const aspect = logo.width / logo.height;
  const lh = 76;
  const lw = lh * aspect;
  ctx.drawImage(logo, W / 2 - lw / 2, py + (pillH - lh) / 2, lw, lh);
  ctx.restore();
}

function drawProductCard(img, cx, cy, size, opts = {}) {
  const {
    angle = 0,
    scale = 1,
    alpha = 1,
    tag = null,
    tagBg = '#E01E37',
    tagFg = '#FFFFFF',
    borderColor = '#FFFFFF',
    borderWidth = 14,
    radius = 36,
    imgZoom = 1.02,
  } = opts;

  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(cx, cy);
  ctx.rotate((angle * Math.PI) / 180);
  ctx.scale(scale, scale);

  // Drop shadow card
  ctx.shadowColor = 'rgba(20, 24, 36, 0.24)';
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 18;
  roundRectPath(-size / 2, -size / 2, size, size, radius);
  ctx.fillStyle = borderColor;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Inner clipped image
  const inner = size - borderWidth * 2;
  ctx.save();
  roundRectPath(-inner / 2, -inner / 2, inner, inner, Math.max(8, radius - 10));
  ctx.clip();
  drawCover(img, -inner / 2, -inner / 2, inner, inner, imgZoom);
  ctx.restore();

  // Optional corner tag
  if (tag) {
    ctx.font = '900 28px ' + FONT_DISPLAY;
    const tw = ctx.measureText(tag).width + 40;
    const th = 54;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    roundRectPath(size / 2 - tw - 16, -size / 2 + 16, tw, th, 27);
    ctx.fillStyle = tagBg;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = tagFg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, size / 2 - tw / 2 - 16, -size / 2 + 16 + th / 2 + 1);
  }
  ctx.restore();
}

function drawWipeTransition(progress, color = '#E01E37') {
  if (progress <= 0 || progress >= 1) return;
  // Crisp fast diagonal ribbon wipe that sweeps across cleanly in 0.28s
  ctx.save();
  const x = lerp(-W * 0.5, W * 1.45, easeInOutCubic(progress));
  ctx.translate(x, H / 2);
  ctx.rotate((-14 * Math.PI) / 180);
  ctx.fillStyle = color;
  ctx.fillRect(-140, -H, 280, H * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(140, -H, 34, H * 2);
  ctx.restore();
}

function drawProgressBar(frame) {
  const pct = frame / (TOTAL - 1);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, 0, W, 9);
  ctx.fillStyle = '#E01E37';
  ctx.fillRect(0, 0, W * pct, 9);
}

// =========================================================================
// SCENE 1 (0..100 | 0.00s - 3.36s): ULAANBAATAR WAREHOUSE DOORS OPEN HOOK
// =========================================================================
function renderScene1(f, sec) {
  const p = f / 100;
  const zoom = lerp(1.18, 1.03, easeOutCubic(p));
  const panY = lerp(25, -15, easeOutCubic(p));
  drawCover(IMGS.ubGates, 0, 0, W, H, zoom, 0, panY);

  // Clean atmospheric legibility scrim top & bottom
  const topG = ctx.createLinearGradient(0, 0, 0, 740);
  topG.addColorStop(0, 'rgba(10, 20, 42, 0.72)');
  topG.addColorStop(0.55, 'rgba(10, 20, 42, 0.35)');
  topG.addColorStop(1, 'rgba(10, 20, 42, 0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, W, 740);

  const botG = ctx.createLinearGradient(0, 1240, 0, H);
  botG.addColorStop(0, 'rgba(10, 16, 30, 0)');
  botG.addColorStop(0.5, 'rgba(10, 16, 30, 0.65)');
  botG.addColorStop(1, 'rgba(10, 16, 30, 0.90)');
  ctx.fillStyle = botG;
  ctx.fillRect(0, 1240, W, H - 1240);

  // Subtle warm sun flare sweep
  ctx.save();
  const flareX = lerp(-200, W + 200, p);
  const fg = ctx.createRadialGradient(flareX, 420, 10, flareX, 420, 420);
  fg.addColorStop(0, 'rgba(255, 240, 195, 0.28)');
  fg.addColorStop(1, 'rgba(255, 240, 195, 0)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, W, 900);
  ctx.restore();

  // Logo header springs in
  const logoT = easeOutBack(clamp(f / 14));
  drawLogoHeader(sec, true, clamp(f / 8));

  // Location tag
  if (f >= 4) {
    drawPill(W / 2, 232, 'УЛААНБААТАР ХОТ · ОНЦГОЙ ХУДАЛДАА', {
      font: '800 24px ' + FONT_UI,
      bg: 'rgba(15, 25, 48, 0.78)',
      fg: '#FFFFFF',
      border: 'rgba(255,255,255,0.45)',
      height: 50,
      padX: 30,
      alpha: clamp((f - 4) / 10),
      scale: lerp(0.85, 1, easeOutCubic((f - 4) / 12)),
    });
  }

  // Red urgency stamp
  if (f >= 8) {
    const t = clamp((f - 8) / 14);
    drawPill(W / 2, 338, 'АГУУЛАХ ЧӨЛӨӨЛӨХ ХУДАЛДАА', {
      font: '900 38px ' + FONT_DISPLAY,
      bg: '#E01E37',
      fg: '#FFFFFF',
      height: 78,
      padX: 44,
      alpha: clamp(t * 1.4),
      scale: easeOutBack(t, 1.8),
      shadow: 'rgba(224, 30, 55, 0.55)',
    });
  }

  // Giant 50% Hero Slam with Beat Pulse
  if (f >= 16) {
    const t = clamp((f - 16) / 16);
    const pulse = 1 + beatPulse(sec) * 0.035;
    const sc = easeOutBack(t, 1.65) * pulse;
    ctx.save();
    ctx.translate(W / 2, 540);
    ctx.scale(sc, sc);
    ctx.globalAlpha = clamp(t * 1.6);
    ctx.font = '900 250px ' + FONT_DISPLAY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Crisp 3D ink-blue extruded shadow + crimson rim glow
    ctx.shadowColor = 'rgba(12, 24, 52, 0.75)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 18;
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#142B59';
    ctx.strokeText('50%', 0, 0);

    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('50%', 0, 0);
    ctx.restore();

    // Subtitle under 50%
    if (f >= 26) {
      const st = clamp((f - 26) / 12);
      ctx.save();
      ctx.globalAlpha = easeOutCubic(st);
      ctx.font = '900 42px ' + FONT_DISPLAY;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFE566';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 16;
      ctx.fillText('ХҮРТЭЛ ШУУД ХЯМДРАЛ', W / 2, 680);
      ctx.restore();
    }
  }

  // Bottom frosted info card (inside Reels safe zone)
  if (f >= 32) {
    const bt = clamp((f - 32) / 16);
    const yOff = lerp(60, 0, easeOutCubic(bt));
    ctx.save();
    ctx.globalAlpha = easeOutCubic(bt);
    ctx.translate(W / 2, 1515 + yOff);
    roundRectPath(-455, -88, 910, 176, 36);
    ctx.fillStyle = 'rgba(20, 24, 36, 0.80)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 40px ' + FONT_DISPLAY;
    ctx.fillText('ЧАНАРТАЙ ХҮҮХДИЙН ХУВЦАС', 0, -24);
    ctx.fillStyle = '#FFE566';
    ctx.font = '800 32px ' + FONT_UI;
    ctx.fillText('Өвлийн куртка · 100% хөвөн цамц · 90–130 размер', 0, 32);
    ctx.restore();
  }
}

// =========================================================================
// SCENE 2 (101..201 | 3.36s - 6.72s): WINTER COAT QUALITY HEROES
// =========================================================================
function renderScene2(lf, sec) {
  const p = lf / 100;

  // Warm luxury cream editorial studio background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FDF8F0');
  bg.addColorStop(0.55, '#F6EBDC');
  bg.addColorStop(1, '#EFE0CA');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative architectural grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 24, 36, 0.05)';
  ctx.lineWidth = 2;
  for (let x = 90; x < W; x += 180) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 120; y < H; y += 180) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.restore();

  // Giant subtle moving background watermark
  ctx.save();
  ctx.font = '900 170px ' + FONT_DISPLAY;
  ctx.fillStyle = 'rgba(224, 30, 55, 0.06)';
  const mx = lerp(0, -420, p);
  ctx.fillText('UNANA  50%  ЧАНАР  UNANA', mx, 470);
  ctx.fillText('50%  ӨВЛИЙН КУРТКА  50%', -mx - 650, 1280);
  ctx.restore();

  drawLogoHeader(sec, false, 1);

  // Top section eyebrow
  drawPill(W / 2, 242, '01 · ӨВЛИЙН ЗУЗААН КУРТКАНУУД', {
    font: '900 30px ' + FONT_DISPLAY,
    bg: '#141824',
    fg: '#FFFFFF',
    height: 62,
    padX: 38,
    alpha: clamp(lf / 10),
    scale: easeOutBack(clamp(lf / 14)),
  });

  // 3 HD Flat-lay winter puffer cards popping in on beat!
  const float1 = Math.sin(sec * 3.1) * 8;
  const float2 = Math.cos(sec * 2.8) * 9;
  const float3 = Math.sin(sec * 3.4 + 1.1) * 7;

  // Card 1: Burgundy Parka (Top Left)
  const c1 = clamp((lf - 4) / 16);
  if (c1 > 0) {
    drawProductCard(IMGS.burgundy, 315, 585 + float1, 470, {
      angle: -3.2,
      scale: easeOutBack(c1, 1.4),
      alpha: clamp(c1 * 1.8),
      tag: '-50%',
      tagBg: '#E01E37',
      imgZoom: lerp(1.06, 1.0, p),
    });
  }

  // Card 2: Charcoal/Olive Colorblock Puffer (Mid Right)
  const c2 = clamp((lf - 18) / 16);
  if (c2 > 0) {
    drawProductCard(IMGS.colorblock, 755, 815 + float2, 495, {
      angle: 2.8,
      scale: easeOutBack(c2, 1.4),
      alpha: clamp(c2 * 1.8),
      tag: 'ДУЛААН',
      tagBg: '#141824',
      imgZoom: lerp(1.06, 1.0, p),
    });
  }

  // Card 3: Black Plaid-Trimmed Puffer (Lower Left)
  const c3 = clamp((lf - 32) / 16);
  if (c3 > 0) {
    drawProductCard(IMGS.blackPlaid, 330, 1135 + float3, 470, {
      angle: -2.0,
      scale: easeOutBack(c3, 1.4),
      alpha: clamp(c3 * 1.8),
      tag: 'САЛХИ НЭВТРЭХГҮЙ',
      tagBg: '#E01E37',
      imgZoom: lerp(1.05, 1.0, p),
    });
  }

  // Quality floating badges on lower right
  const badges = [
    { f: 42, y: 1120, txt: '✓ ХӨНГӨН · ЭДЭЛГЭЭ САЙТАЙ' },
    { f: 52, y: 1196, txt: '✓ ХАЛУУН ДУЛААНАА ХАДГАЛНА' },
    { f: 62, y: 1272, txt: '✓ 90–130 РАЗМЕР БЭЛЭН' },
  ];
  for (const b of badges) {
    if (lf >= b.f) {
      const bt = clamp((lf - b.f) / 12);
      drawPill(816, b.y, b.txt, {
        font: '800 20px ' + FONT_UI,
        bg: '#FFFFFF',
        fg: '#141824',
        border: 'rgba(20,24,36,0.12)',
        height: 52,
        padX: 20,
        alpha: easeOutCubic(bt),
        scale: lerp(0.85, 1, easeOutBack(bt)),
        shadow: 'rgba(20,24,36,0.10)',
      });
    }
  }

  // Bottom bold crimson manifesto banner (inside safe zone)
  const banT = clamp((lf - 14) / 16);
  if (banT > 0) {
    ctx.save();
    ctx.globalAlpha = easeOutCubic(banT);
    const by = lerp(1610, 1515, easeOutCubic(banT));
    ctx.shadowColor = 'rgba(224, 30, 55, 0.34)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    roundRectPath(64, by - 78, W - 128, 156, 36);
    ctx.fillStyle = '#E01E37';
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 35px ' + FONT_DISPLAY;
    ctx.fillText('ЧАНАР ХЭВЭЭР — ҮНЭ 50% ХЯМДАРЛАА!', W / 2, by - 16);
    ctx.fillStyle = '#FFE566';
    ctx.font = '800 28px ' + FONT_UI;
    ctx.fillText('Өвлийн жиндүү хүйтэнд хамгийн дулаан сонголт', W / 2, by + 38);
    ctx.restore();
  }

  // Entry wipe
  drawWipeTransition(lf / 9, '#E01E37');
}

// =========================================================================
// SCENE 3 (202..316 | 6.72s - 10.56s): 100% COTTON SWEATSHIRTS CATALOG
// =========================================================================
function renderScene3(lf, sec) {
  const p = lf / 114;

  // Soft blush-ivory boutique canvas
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#FFF8F4');
  bg.addColorStop(0.55, '#FDEEE8');
  bg.addColorStop(1, '#F9E4DC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft decorative radial glow
  const rg = ctx.createRadialGradient(W / 2, 720, 60, W / 2, 720, 640);
  rg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, H);

  drawLogoHeader(sec, false, 1);

  // Eyebrow + Bold Headline
  drawPill(W / 2, 240, '02 · 100% ХӨВӨН ДААВУУ ЦАМЦНУУД', {
    font: '900 30px ' + FONT_DISPLAY,
    bg: '#E01E37',
    fg: '#FFFFFF',
    height: 62,
    padX: 38,
    alpha: clamp(lf / 10),
    scale: easeOutBack(clamp(lf / 14)),
  });

  ctx.save();
  ctx.globalAlpha = clamp((lf - 6) / 12);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#141824';
  ctx.font = '800 28px ' + FONT_UI;
  ctx.fillText('Хүүхдийн арьсанд зөөлөн · Харшил өгөхгүй · Захтай загварууд', W / 2, 314);
  ctx.restore();

  // Center Hero Card: Real Collared Puppy Trio from Amka's Shop!
  const heroT = clamp((lf - 4) / 16);
  const heroPulse = 1 + beatPulse(sec) * 0.014;
  drawProductCard(IMGS.collaredTrio, W / 2, 685, 650, {
    angle: Math.sin(sec * 1.9) * 1.2,
    scale: easeOutBack(heroT, 1.35) * heroPulse,
    alpha: clamp(heroT * 1.8),
    tag: '50% SALE',
    tagBg: '#E01E37',
    borderWidth: 18,
    radius: 46,
    imgZoom: lerp(1.06, 1.0, p),
  });

  // Smooth horizontal gliding product carousel strip below hero card
  const stripItems = [
    { img: IMGS.pinkStudio, label: 'Ягаан дэйзи' },
    { img: IMGS.lavenderStudio, label: 'Нил ягаан' },
    { img: IMGS.collaredPink, label: 'Захтай ягаан' },
    { img: IMGS.collaredGrey, label: 'Захтай саарал' },
    { img: IMGS.collaredCream, label: 'Цагаан крем' },
    { img: IMGS.lavenderDaisy, label: 'Цэцгэн хээ' },
  ];
  const cardSize = 310;
  const gap = 36;
  const stride = cardSize + gap;
  const scrollX = lerp(180, -stride * 2.35, easeInOutCubic(p));

  ctx.save();
  const stripAlpha = clamp((lf - 14) / 14);
  ctx.globalAlpha = stripAlpha;
  stripItems.forEach((item, idx) => {
    const cx = scrollX + idx * stride + cardSize / 2;
    if (cx < -cardSize || cx > W + cardSize) return;
    const cy = 1235 + Math.sin(sec * 3 + idx * 0.9) * 8;
    drawProductCard(item.img, cx, cy, cardSize, {
      angle: idx % 2 === 0 ? -1.5 : 1.5,
      borderWidth: 12,
      radius: 28,
      imgZoom: 1.03,
    });
    // Mini caption pill under card
    drawPill(cx, cy + cardSize / 2 + 12, item.label, {
      font: '800 23px ' + FONT_UI,
      bg: '#141824',
      fg: '#FFFFFF',
      height: 44,
      padX: 24,
      shadow: 'rgba(0,0,0,0.18)',
    });
  });
  ctx.restore();

  // Bottom dark anchor bar
  const botT = clamp((lf - 20) / 14);
  if (botT > 0) {
    ctx.save();
    ctx.globalAlpha = easeOutCubic(botT);
    roundRectPath(64, 1465, W - 128, 134, 34);
    ctx.fillStyle = '#141824';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 38px ' + FONT_DISPLAY;
    ctx.fillText('ӨНГӨ, ЗАГВАРЫН ӨРГӨН СОНГОЛТ', W / 2, 1516);
    ctx.fillStyle = '#FFE566';
    ctx.font = '800 29px ' + FONT_UI;
    ctx.fillText('90 · 100 · 110 · 120 · 130 РАЗМЕРУУД — БҮГД -50%', W / 2, 1566);
    ctx.restore();
  }

  drawWipeTransition(lf / 9, '#141824');
}

// =========================================================================
// SCENE 4 (317..417 | 10.56s - 13.92s): SPLIT-SCREEN RUSH + REAL UNANA SHOP
// =========================================================================
function renderScene4(lf, sec) {
  const p = lf / 100;

  // Top Half: Unmanned overflowing shopping cart rushing in Ulaanbaatar!
  const topH = 955;
  drawCover(IMGS.ubCart, 0, 0, W, topH, lerp(1.16, 1.03, easeOutCubic(p)), lerp(-28, 20, p), 0);

  // Bottom Half: Real UNANA Boutique Racks!
  drawCover(IMGS.storeRacks, 0, topH, W, H - topH, lerp(1.04, 1.15, easeOutCubic(p)), lerp(20, -24, p), 0);

  // Top gradient scrim for headline crispness
  const tg = ctx.createLinearGradient(0, 0, 0, 440);
  tg.addColorStop(0, 'rgba(12, 20, 38, 0.78)');
  tg.addColorStop(1, 'rgba(12, 20, 38, 0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, W, 440);

  // Bottom scrim for safe-zone caption
  const bg = ctx.createLinearGradient(0, 1380, 0, H);
  bg.addColorStop(0, 'rgba(12, 18, 30, 0)');
  bg.addColorStop(0.55, 'rgba(12, 18, 30, 0.76)');
  bg.addColorStop(1, 'rgba(12, 18, 30, 0.92)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 1380, W, H - 1380);

  drawLogoHeader(sec, true, 1);

  // Bold top urgency headline
  const ht = clamp((lf - 4) / 14);
  if (ht > 0) {
    ctx.save();
    ctx.globalAlpha = easeOutCubic(ht);
    ctx.translate(W / 2, 275 + lerp(28, 0, easeOutCubic(ht)));
    ctx.textAlign = 'center';
    ctx.font = '900 50px ' + FONT_DISPLAY;
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('РАЗМЕРУУД НҮДЭН ДЭЭР', 0, 0);
    ctx.fillStyle = '#FFE566';
    ctx.fillText('ДУУСЧ БАЙНА!', 0, 62);
    ctx.restore();
  }

  // Diagonal Crimson Clearance Tape cutting across the split line!
  ctx.save();
  ctx.translate(W / 2, topH);
  ctx.rotate((-2.6 * Math.PI) / 180);
  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#E01E37';
  ctx.fillRect(-700, -56, 1400, 112);
  ctx.shadowColor = 'transparent';
  // Crisp white tape edge lines
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-700, -48, 1400, 5);
  ctx.fillRect(-700, 43, 1400, 5);

  // Scrolling tape text
  ctx.font = '900 38px ' + FONT_DISPLAY;
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  const ticker = '★  50% SALE  ★  АГУУЛАХ ЧӨЛӨӨЛӨХ ХУДАЛДАА  ★  БЭЛЭН БАРАА ДУУСЧ БАЙНА  ';
  const tx = -((lf * 9.5) % 1480);
  ctx.fillText(ticker + ticker, tx - 650, 2);
  ctx.restore();

  // Bottom real-shop badge
  const bt = clamp((lf - 16) / 14);
  if (bt > 0) {
    drawPill(W / 2, 1500, 'UNANA ДЭЛГҮҮР · БҮХ БЭЛЭН БАРАА -50%', {
      font: '900 33px ' + FONT_DISPLAY,
      bg: '#FFFFFF',
      fg: '#141824',
      height: 76,
      padX: 44,
      alpha: easeOutCubic(bt),
      scale: easeOutBack(bt, 1.3),
      shadow: 'rgba(0,0,0,0.38)',
    });
    ctx.save();
    ctx.globalAlpha = easeOutCubic(bt);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFE566';
    ctx.font = '800 30px ' + FONT_UI;
    ctx.fillText('Шууд ирж өмсөж шалгаад тал үнээр аваарай!', W / 2, 1585);
    ctx.restore();
  }

  drawWipeTransition(lf / 8, '#E01E37');
}

// =========================================================================
// SCENE 5 (418..518 | 13.92s - 17.28s): WAREHOUSE CLEARANCE PROOF + COUNTER
// =========================================================================
function renderScene5(lf, sec) {
  const p = lf / 100;

  // Crossfade from UB Forklift -> UB White Editorial Skyline mid-scene!
  const mix = clamp((lf - 46) / 14);
  drawCover(IMGS.ubForklift, 0, 0, W, H, lerp(1.12, 1.03, p), 0, lerp(18, -18, p));
  if (mix > 0) {
    ctx.save();
    ctx.globalAlpha = easeInOutCubic(mix);
    drawCover(IMGS.ubEditorial, 0, 0, W, H, lerp(1.09, 1.02, (lf - 46) / 54), 0, 0);
    ctx.restore();
  }

  // Clean atmospheric legibility scrims
  const tg = ctx.createLinearGradient(0, 0, 0, 620);
  tg.addColorStop(0, 'rgba(14, 24, 48, 0.72)');
  tg.addColorStop(1, 'rgba(14, 24, 48, 0)');
  ctx.fillStyle = tg;
  ctx.fillRect(0, 0, W, 620);

  const bg = ctx.createLinearGradient(0, 1180, 0, H);
  bg.addColorStop(0, 'rgba(14, 20, 36, 0)');
  bg.addColorStop(0.45, 'rgba(14, 20, 36, 0.74)');
  bg.addColorStop(1, 'rgba(14, 20, 36, 0.92)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 1180, W, H - 1180);

  drawLogoHeader(sec, true, 1);

  // Animated Price-Drop Counter: 100% -> 50%!
  const dropP = easeOutQuart(clamp((lf - 6) / 36));
  const pctVal = Math.round(lerp(100, 50, dropP));
  const locked = lf >= 42;
  const pulse = locked ? 1 + beatPulse(sec) * 0.045 : 1;

  ctx.save();
  ctx.translate(W / 2, 425);
  ctx.scale(pulse, pulse);
  // Frosted circular crimson halo behind counter
  ctx.shadowColor = 'rgba(224, 30, 55, 0.55)';
  ctx.shadowBlur = 42;
  roundRectPath(-275, -138, 550, 276, 56);
  ctx.fillStyle = locked ? 'rgba(224, 30, 55, 0.95)' : 'rgba(20, 24, 36, 0.88)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFE566';
  ctx.font = '800 30px ' + FONT_UI;
  ctx.fillText(locked ? 'ТАЛ ҮНЭЭР!' : 'ҮНЭ БУУЖ БАЙНА...', 0, -78);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 156px ' + FONT_DISPLAY;
  ctx.textBaseline = 'middle';
  ctx.fillText('-' + pctVal + '%', 0, 28);
  ctx.restore();

  // Bottom editorial proof block
  const bt = clamp((lf - 14) / 14);
  if (bt > 0) {
    ctx.save();
    ctx.globalAlpha = easeOutCubic(bt);
    ctx.translate(W / 2, 1465 + lerp(40, 0, easeOutCubic(bt)));
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 48px ' + FONT_DISPLAY;
    ctx.fillText('ТАЛ ҮНЭЭР АВАХ', 0, -56);
    ctx.fillStyle = '#FFE566';
    ctx.fillText('ХОВОР БОЛОМЖ!', 0, 8);
    ctx.shadowColor = 'transparent';

    drawPill(0, 96, 'ШИЛДЭГ ЗАГВАР · ХАМГИЙН ХЯМД ҮНЭ', {
      font: '800 29px ' + FONT_UI,
      bg: 'rgba(255,255,255,0.16)',
      fg: '#FFFFFF',
      border: 'rgba(255,255,255,0.45)',
      height: 64,
      padX: 36,
    });
    ctx.restore();
  }

  drawWipeTransition(lf / 8, '#141824');
}

// =========================================================================
// SCENE 6 (519..619 | 17.28s - 20.64s): URGENCY COUNTDOWN — RUSH TODAY!
// =========================================================================
function renderScene6(lf, sec) {
  const p = lf / 100;
  drawCover(IMGS.ubPallet, 0, 0, W, H, lerp(1.16, 1.04, easeOutCubic(p)), lerp(14, -14, p), 0);

  // Warm crimson-ink atmospheric vignette for high-energy urgency
  const ov = ctx.createLinearGradient(0, 0, 0, H);
  ov.addColorStop(0, 'rgba(18, 12, 22, 0.72)');
  ov.addColorStop(0.42, 'rgba(18, 12, 22, 0.45)');
  ov.addColorStop(0.75, 'rgba(22, 10, 18, 0.84)');
  ov.addColorStop(1, 'rgba(16, 8, 14, 0.94)');
  ctx.fillStyle = ov;
  ctx.fillRect(0, 0, W, H);

  drawLogoHeader(sec, true, 1);

  // Pulsing red LIVE dot urgency badge
  const dotPulse = 0.55 + 0.45 * Math.sin(sec * 12);
  drawPill(W / 2, 268, 'ЗӨВХӨН БЭЛЭН БАРАА ДУУСТАЛ', {
    font: '900 29px ' + FONT_DISPLAY,
    bg: '#E01E37',
    fg: '#FFFFFF',
    height: 64,
    padX: 38,
    dot: true,
    dotColor: 'rgba(255, 229, 102, ' + dotPulse.toFixed(2) + ')',
    scale: easeOutBack(clamp(lf / 12)),
    shadow: 'rgba(224, 30, 55, 0.55)',
  });

  // Monumental stacked urgency headline
  const ht = clamp((lf - 6) / 14);
  if (ht > 0) {
    const sc = easeOutBack(ht, 1.45);
    ctx.save();
    ctx.translate(W / 2, 468);
    ctx.scale(sc, sc);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = 28;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 94px ' + FONT_DISPLAY;
    ctx.fillText('ӨНӨӨДӨР', 0, -48);
    ctx.fillStyle = '#FFE566';
    ctx.font = '900 84px ' + FONT_DISPLAY;
    ctx.fillText('АМЖИЖ ИРЭЭРЭЙ!', 0, 58);
    ctx.restore();
  }

  // 3 staggered benefit cards popping on beat inside bottom safe zone
  const perks = [
    { f: 18, y: 1275, text: '✓  Бүх бараа 50% хүртэл шууд хямдралтай' },
    { f: 32, y: 1380, text: '✓  Дэлгүүрт шууд өмсөж шалгаад авах боломжтой' },
    { f: 46, y: 1485, text: '✓  Улаанбаатар хот дотор шуурхай хүргэлттэй' },
  ];
  for (const pk of perks) {
    if (lf >= pk.f) {
      const pt = clamp((lf - pk.f) / 14);
      const xOff = lerp(-80, 0, easeOutCubic(pt));
      ctx.save();
      ctx.globalAlpha = easeOutCubic(pt);
      ctx.translate(W / 2 + xOff, pk.y);
      roundRectPath(-455, -42, 910, 84, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#141824';
      ctx.font = '800 31px ' + FONT_UI;
      ctx.fillText(pk.text, -415, 2);
      ctx.restore();
    }
  }

  drawWipeTransition(lf / 8, '#E01E37');
}

// =========================================================================
// SCENE 7 (620..719 | 20.64s - 24.00s): GRAND FINALE SAVABLE END-CARD
// =========================================================================
function renderScene7(lf, sec) {
  const p = lf / 99;

  // Softly blurred snowy Ulaanbaatar skyline backdrop
  ctx.save();
  ctx.filter = 'blur(12px) brightness(0.92)';
  drawCover(IMGS.ubSnow, -24, -24, W + 48, H + 48, lerp(1.08, 1.02, p), 0, 0);
  ctx.restore();

  // Warm icy overlay
  ctx.fillStyle = 'rgba(15, 24, 44, 0.36)';
  ctx.fillRect(0, 0, W, H);

  // Clean White Luxury Savable Store Card (centered in Instagram/TikTok safe zone!)
  const cardT = clamp(lf / 16);
  const sc = easeOutBack(cardT, 1.25);
  ctx.save();
  ctx.translate(W / 2, 875);
  ctx.scale(sc, sc);
  ctx.globalAlpha = clamp(cardT * 1.6);

  ctx.shadowColor = 'rgba(10, 18, 36, 0.42)';
  ctx.shadowBlur = 54;
  ctx.shadowOffsetY = 24;
  roundRectPath(-455, -670, 910, 1340, 56);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Top crimson ribbon accent bar inside card
  ctx.save();
  roundRectPath(-455, -670, 910, 1340, 56);
  ctx.clip();
  ctx.fillStyle = '#E01E37';
  ctx.fillRect(-455, -670, 910, 26);
  ctx.restore();

  // Large crisp UNANA paint-splash logo
  const logo = IMGS.logo;
  const lh = 165;
  const lw = lh * (logo.width / logo.height);
  ctx.drawImage(logo, -lw / 2, -590, lw, lh);

  // Crimson 50% badge with gentle beat pulse
  const pulse = 1 + beatPulse(sec) * 0.03;
  ctx.save();
  ctx.translate(0, -310);
  ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E01E37';
  ctx.font = '900 185px ' + FONT_DISPLAY;
  ctx.fillText('50%', 0, 0);
  ctx.restore();

  drawPill(0, -175, 'АГУУЛАХ ЧӨЛӨӨЛӨХ ХУДАЛДАА', {
    font: '900 32px ' + FONT_DISPLAY,
    bg: '#141824',
    fg: '#FFFFFF',
    height: 64,
    padX: 40,
    shadow: null,
  });

  // Clean horizontal divider
  ctx.strokeStyle = 'rgba(20, 24, 36, 0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-360, -96);
  ctx.lineTo(360, -96);
  ctx.stroke();

  // Store Location Block (ultra clear for screenshots!)
  ctx.textAlign = 'center';
  ctx.fillStyle = '#E01E37';
  ctx.font = '900 28px ' + FONT_DISPLAY;
  ctx.fillText('ДЭЛГҮҮРИЙН ХАЯГ', 0, -36);

  ctx.fillStyle = '#141824';
  ctx.font = '900 44px ' + FONT_DISPLAY;
  ctx.fillText('Зүүн 4 зам, Хархорум плаза', 0, 32);
  ctx.font = '800 38px ' + FONT_UI;
  ctx.fillStyle = '#334155';
  ctx.fillText('2 давхар, 201 тоот', 0, 96);

  // Big Unmissable Phone Box
  roundRectPath(-340, 168, 680, 146, 36);
  ctx.fillStyle = '#FDF2F4';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#E01E37';
  ctx.stroke();

  ctx.fillStyle = '#E01E37';
  ctx.font = '800 26px ' + FONT_UI;
  ctx.fillText('ЗАХИАЛГА & ЛАВЛАХ УТАС', 0, 212);
  ctx.fillStyle = '#141824';
  ctx.font = '900 66px ' + FONT_DISPLAY;
  ctx.fillText('8030-0604', 0, 274);

  // Final pulsing crimson CTA Button
  const ctaPulse = 1 + Math.sin(sec * 7) * 0.025;
  drawPill(0, 446, 'ЧАТААР ЗАХИАЛАХ · ОДОО ХОЛБОГДОХ →', {
    font: '900 30px ' + FONT_DISPLAY,
    bg: '#E01E37',
    fg: '#FFFFFF',
    height: 86,
    padX: 46,
    scale: ctaPulse,
    shadow: 'rgba(224, 30, 55, 0.42)',
  });

  ctx.fillStyle = '#64748B';
  ctx.font = '700 26px ' + FONT_UI;
  ctx.fillText('Улаанбаатар хот · Бэлэн бараа дуустал', 0, 565);

  ctx.restore();
}

// Master per-frame router
window.renderFrame = function (f) {
  const sec = f / FPS;
  ctx.clearRect(0, 0, W, H);

  if (f <= 100) {
    renderScene1(f, sec);
  } else if (f <= 201) {
    renderScene2(f - 101, sec);
  } else if (f <= 316) {
    renderScene3(f - 202, sec);
  } else if (f <= 417) {
    renderScene4(f - 317, sec);
  } else if (f <= 518) {
    renderScene5(f - 418, sec);
  } else if (f <= 619) {
    renderScene6(f - 519, sec);
  } else {
    renderScene7(f - 620, sec);
  }

  drawProgressBar(f);
  return canvas.toDataURL('image/jpeg', 0.94);
};
</script>
</body>
</html>`;
}

async function main() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`Static asset server listening at ${baseUrl}`);

  const browser = await chromium.launch({
    executablePath: '/usr/local/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu-sandbox'],
  });

  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
  page.on('pageerror', (err) => console.error('[PAGE ERROR]', err));
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.initAssets());
  console.log('All images & Cyrillic web fonts loaded.');

  // Spawn FFmpeg accepting MJPEG frames on stdin + mastered AAC soundtrack
  const ffmpeg = spawn(
    'ffmpeg',
    [
      '-y',
      '-v', 'error',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-framerate', String(FPS),
      '-i', 'pipe:0',
      '-i', AUDIO_PATH,
      '-map', '0:v:0',
      '-map', '1:a:0',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      '-c:a', 'copy',
      '-shortest',
      OUTPUT_PATH,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  const keyFramesToSave = new Set([45, 165, 265, 365, 470, 575, 675]);
  const t0 = Date.now();

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const dataUrl = await page.evaluate((idx) => window.renderFrame(idx), f);
    const base64 = dataUrl.slice('data:image/jpeg;base64,'.length);
    const buf = Buffer.from(base64, 'base64');

    if (keyFramesToSave.has(f)) {
      fs.writeFileSync(path.join(PREVIEW_DIR, `frame_${String(f).padStart(3, '0')}.jpg`), buf);
    }

    if (!ffmpeg.stdin.write(buf)) {
      await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }

    if (f % 120 === 0 || f === TOTAL_FRAMES - 1) {
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`Rendered frame ${f + 1}/${TOTAL_FRAMES} (${elapsed}s)`);
    }
  }

  ffmpeg.stdin.end();
  await new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))
    );
  });

  await browser.close();
  server.close();
  console.log(`SUCCESS! Saved 9:16 promo reel to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
