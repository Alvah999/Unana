import { COLLECTION_PANELS, PRODUCT_CATALOG } from '../data/products';
import type {
  ExportOptions,
  PosterConfig,
  ProductAsset,
  TypographyPreset,
} from '../types/poster';
import { loadImage } from './imageCache';

export const POSTER_BASE_WIDTH = 1080;
export const POSTER_BASE_HEIGHT = 1350;

interface FontSpec {
  kickerFamily: string;
  displayFamily: string;
  subtitleFamily: string;
  subtitleItalic: boolean;
  displayWeight: number;
  kickerWeight: number;
}

/**
 * All font families include native Mongolian Cyrillic (Ө/ө, Ү/ү) glyphs.
 */
function getFontSpec(preset: TypographyPreset): FontSpec {
  switch (preset) {
    case 'couture':
      return {
        kickerFamily: '"Manrope", sans-serif',
        displayFamily: '"Playfair Display", Georgia, serif',
        subtitleFamily: '"Cormorant Garamond", Georgia, serif',
        subtitleItalic: true,
        displayWeight: 700,
        kickerWeight: 600,
      };
    case 'editorial':
      return {
        kickerFamily: '"Manrope", sans-serif',
        displayFamily: '"Playfair Display", Georgia, serif',
        subtitleFamily: '"Manrope", sans-serif',
        subtitleItalic: false,
        displayWeight: 700,
        kickerWeight: 600,
      };
    case 'campaign':
      return {
        kickerFamily: '"Manrope", sans-serif',
        displayFamily: '"Montserrat", "Manrope", sans-serif',
        subtitleFamily: '"Manrope", sans-serif',
        subtitleItalic: false,
        displayWeight: 800,
        kickerWeight: 600,
      };
  }
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function measureTrackedWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  trackingPx: number
): number {
  if (!text) return 0;
  const chars = Array.from(text);
  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    total += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) total += trackingPx;
  }
  return total;
}

function wrapTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  trackingPx: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (measureTrackedWidth(ctx, candidate, trackingPx) <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }

  return lines;
}

function drawTrackedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign,
  trackingPx: number
): void {
  if (!text) return;
  const totalWidth = measureTrackedWidth(ctx, text, trackingPx);
  let cursorX = x;
  if (align === 'center') cursorX = x - totalWidth / 2;
  else if (align === 'right') cursorX = x - totalWidth;

  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += ctx.measureText(chars[i]).width + trackingPx;
  }
  ctx.textAlign = prevAlign;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  options?: {
    crop?: { x: number; y: number; w: number; h: number };
    zoom?: number;
    offsetYPercent?: number;
  }
): void {
  const crop = options?.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const zoom = options?.zoom ?? 1;
  const offsetYPercent = options?.offsetYPercent ?? 0;

  const srcX = img.naturalWidth * crop.x;
  const srcY = img.naturalHeight * crop.y;
  const srcW = img.naturalWidth * crop.w;
  const srcH = img.naturalHeight * crop.h;

  const srcAspect = srcW / srcH;
  const dstAspect = dw / dh;

  let drawW = dw;
  let drawH = dh;

  if (srcAspect > dstAspect) {
    drawH = dh * zoom;
    drawW = drawH * srcAspect;
  } else {
    drawW = dw * zoom;
    drawH = drawW / srcAspect;
  }

  const drawX = dx + (dw - drawW) / 2;
  const drawY = dy + (dh - drawH) / 2 + (offsetYPercent / 100) * dh;

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, srcX, srcY, srcW, srcH, drawX, drawY, drawW, drawH);
  ctx.restore();
}

function drawContainedStudioProduct(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  options?: {
    crop?: { x: number; y: number; w: number; h: number };
    zoom?: number;
    offsetYPercent?: number;
    rounded?: number;
    withShadow?: boolean;
  }
): { x: number; y: number; w: number; h: number } {
  const crop = options?.crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const zoom = options?.zoom ?? 1;
  const offsetYPercent = options?.offsetYPercent ?? 0;
  const rounded = options?.rounded ?? 12;

  const srcX = img.naturalWidth * crop.x;
  const srcY = img.naturalHeight * crop.y;
  const srcW = img.naturalWidth * crop.w;
  const srcH = img.naturalHeight * crop.h;

  const srcAspect = srcW / srcH;
  const boxAspect = dw / dh;

  let w = dw;
  let h = dh;
  if (srcAspect > boxAspect) {
    w = dw * zoom;
    h = w / srcAspect;
  } else {
    h = dh * zoom;
    w = h * srcAspect;
  }

  const x = dx + (dw - w) / 2;
  const y = dy + (dh - h) / 2 + (offsetYPercent / 100) * dh;

  ctx.save();
  if (options?.withShadow !== false) {
    ctx.shadowColor = 'rgba(28, 25, 23, 0.16)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 20;
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rounded);
  ctx.fillStyle = '#F7F1E8';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, rounded);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, srcX, srcY, srcW, srcH, x, y, w, h);
  ctx.restore();

  return { x, y, w, h };
}

function resolveProductAsset(
  poster: PosterConfig,
  customProducts: ProductAsset[]
): ProductAsset | null {
  if (poster.selectedProductId === 'campaign') return null;
  const all = [...PRODUCT_CATALOG, ...customProducts];
  return all.find((p) => p.id === poster.selectedProductId) ?? null;
}

function drawKineticCrimsonPosterSync(ctx: CanvasRenderingContext2D, poster: PosterConfig): void {
  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;

  // Deep dramatic crimson studio radial backdrop
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 80, W * 0.5, H * 0.5, 920);
  bg.addColorStop(0, '#DC2038');
  bg.addColorStop(0.58, poster.backgroundColor || '#B8182C');
  bg.addColorStop(1, '#760B19');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 248, 238, 0.08)';
  ctx.lineWidth = 1.5;
  for (const x of [108, 540, 972]) {
    ctx.beginPath();
    ctx.moveTo(x, 36);
    ctx.lineTo(x, H - 36);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 248, 238, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Kinetic echoing outline "50%" waves behind center hero
  ctx.font = '800 320px "Montserrat", "Manrope", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const echoOffsets = [-350, -180, 180, 350];
  for (const dy of echoOffsets) {
    const dist = Math.abs(dy);
    ctx.strokeStyle =
      dist < 220 ? 'rgba(255, 248, 238, 0.22)' : 'rgba(255, 248, 238, 0.11)';
    ctx.lineWidth = dist < 220 ? 3 : 2;
    ctx.strokeText('50%', W / 2, H * 0.5 + dy);
  }

  // Crisp golden geometric corner accents
  ctx.fillStyle = '#F5C533';
  const drawSpark = (cx: number, cy: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.fill();
  };
  drawSpark(140, 330, 26);
  drawSpark(940, 1020, 32);
  drawSpark(920, 260, 16);
  drawSpark(165, 1060, 18);
  ctx.restore();
}

function drawCobaltPopPosterSync(ctx: CanvasRenderingContext2D, poster: PosterConfig): void {
  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;
  const splitY = Math.round(H * 0.65);

  // Upper 65%: Electric UNANA cobalt blue with soft radial studio glow
  const upperBg = ctx.createRadialGradient(W * 0.5, splitY * 0.52, 60, W * 0.5, splitY * 0.52, 740);
  upperBg.addColorStop(0, '#2856BD');
  upperBg.addColorStop(0.65, poster.backgroundColor || '#1D449B');
  upperBg.addColorStop(1, '#112A6B');
  ctx.fillStyle = upperBg;
  ctx.fillRect(0, 0, W, splitY);

  // Lower 35%: Bold vibrant sunshine yellow pop block
  const lowerBg = ctx.createLinearGradient(0, splitY, 0, H);
  lowerBg.addColorStop(0, '#FAD03C');
  lowerBg.addColorStop(1, '#EBB522');
  ctx.fillStyle = lowerBg;
  ctx.fillRect(0, splitY, W, H - splitY);

  // Crisp Bauhaus geometric accents
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W / 2, splitY * 0.58, 390, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(W / 2, splitY * 0.58, 490, 0, Math.PI * 2);
  ctx.stroke();

  // Accent crimson geometric spheres echoing UNANA palette
  ctx.fillStyle = '#E0243C';
  ctx.beginPath();
  ctx.arc(138, 250, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FAD03C';
  ctx.beginPath();
  ctx.arc(955, 310, 24, 0, Math.PI * 2);
  ctx.fill();

  // Crisp horizon stripe between cobalt & yellow
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, splitY - 5, W, 10);

  // Outer gallery inset border
  ctx.strokeStyle = 'rgba(17, 42, 107, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.restore();
}

function drawCollectionPosterSync(
  ctx: CanvasRenderingContext2D,
  poster: PosterConfig,
  selectedProduct: ProductAsset | null,
  loadedPanels: Array<HTMLImageElement | null>
): void {
  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;

  ctx.fillStyle = poster.backgroundColor;
  ctx.fillRect(0, 0, W, H);

  const lightBg = isLightColor(poster.backgroundColor);
  const hairlineColor = lightBg ? 'rgba(28, 25, 23, 0.14)' : 'rgba(247, 241, 232, 0.22)';
  const panelFrameColor = lightBg ? '#FFFDF9' : 'rgba(247, 241, 232, 0.96)';

  const cols = 3;
  const rows = 2;
  const outerMarginX = Math.max(54, Math.min(82, poster.frameWidth + 24));
  const gapX = 24;
  const gapY = poster.showCollectionCaptions ? 46 : 24;
  const panelSize = Math.floor((W - outerMarginX * 2 - gapX * (cols - 1)) / cols);
  const gridWidth = panelSize * cols + gapX * (cols - 1);
  const startX = Math.round((W - gridWidth) / 2);
  const totalGridHeight = panelSize * rows + gapY * (rows - 1);
  const startY = Math.round((H - totalGridHeight) / 2 + 64 + (poster.imageOffsetY / 100) * 180);

  const panels = COLLECTION_PANELS.map((p) => ({ ...p }));
  if (selectedProduct) {
    panels[0] = {
      id: selectedProduct.id,
      code: '01',
      caption: selectedProduct.shortLabel.toUpperCase(),
      url: selectedProduct.url,
      crop: selectedProduct.crop,
    };
  }

  ctx.strokeStyle = hairlineColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(startX, startY - 26);
  ctx.lineTo(startX + gridWidth, startY - 26);
  ctx.stroke();

  const bottomDividerY = startY + totalGridHeight + (poster.showCollectionCaptions ? 34 : 26);
  ctx.beginPath();
  ctx.moveTo(startX, bottomDividerY);
  ctx.lineTo(startX + gridWidth, bottomDividerY);
  ctx.stroke();

  for (let i = 0; i < panels.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const px = startX + col * (panelSize + gapX);
    const py = startY + row * (panelSize + gapY);

    ctx.save();
    ctx.shadowColor = lightBg ? 'rgba(28, 25, 23, 0.08)' : 'rgba(0, 0, 0, 0.22)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = panelFrameColor;
    ctx.fillRect(px, py, panelSize, panelSize);
    ctx.restore();

    const img = loadedPanels[i];
    if (img) {
      drawCoverImage(ctx, img, px + 6, py + 6, panelSize - 12, panelSize - 12, {
        crop: panels[i].crop,
        zoom: poster.imageScale,
      });
    }

    ctx.strokeStyle = hairlineColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, panelSize - 1, panelSize - 1);

    if (poster.showCollectionCaptions) {
      ctx.save();
      ctx.font = '600 13px "Manrope", sans-serif';
      ctx.fillStyle = lightBg ? 'rgba(28, 25, 23, 0.72)' : 'rgba(247, 241, 232, 0.82)';
      ctx.textBaseline = 'top';
      drawTrackedLine(
        ctx,
        `${panels[i].code}   ${panels[i].caption}`,
        px + 2,
        py + panelSize + 11,
        'left',
        1.2
      );
      ctx.restore();
    }
  }
}

function drawPhotographicPosterSync(
  ctx: CanvasRenderingContext2D,
  poster: PosterConfig,
  selectedProduct: ProductAsset | null,
  img: HTMLImageElement | null
): void {
  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;

  ctx.fillStyle = poster.backgroundColor;
  ctx.fillRect(0, 0, W, H);

  if (!img) return;
  const usingCustomProduct = Boolean(selectedProduct);

  if (usingCustomProduct && poster.layoutId === 'product-hero') {
    drawContainedStudioProduct(ctx, img, 58, 170, 540, 990, {
      crop: selectedProduct?.crop,
      zoom: poster.imageScale,
      offsetYPercent: poster.imageOffsetY,
      rounded: 14,
    });
    return;
  }

  const treatment = poster.backgroundTreatment;
  if (treatment === 'framed') {
    const pad = Math.max(24, poster.frameWidth);
    const topPad = pad;
    // Generous bottom gallery mat so the two-line store address & phone sit cleanly on pure mat
    const bottomPad = pad + 78;
    const innerW = W - pad * 2;
    const innerH = H - topPad - bottomPad;

    ctx.save();
    ctx.shadowColor = 'rgba(28, 25, 23, 0.14)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = poster.backgroundColor;
    ctx.fillRect(pad, topPad, innerW, innerH);
    ctx.restore();

    drawCoverImage(ctx, img, pad, topPad, innerW, innerH, {
      crop: selectedProduct?.crop,
      zoom: poster.imageScale,
      offsetYPercent: poster.imageOffsetY,
    });

    // Subtle frosted top veil inside framed winter print so large burgundy serif pops crisply above the girl's hair
    if (poster.layoutId === 'winter-campaign' && poster.text.showAllText) {
      const topGrad = ctx.createLinearGradient(0, topPad, 0, topPad + 305);
      topGrad.addColorStop(0, 'rgba(247, 241, 232, 0.90)');
      topGrad.addColorStop(0.62, 'rgba(247, 241, 232, 0.48)');
      topGrad.addColorStop(1, 'rgba(247, 241, 232, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(pad, topPad, innerW, 305);
    }

    const borderStroke = isLightColor(poster.backgroundColor)
      ? 'rgba(107, 18, 32, 0.22)'
      : 'rgba(247, 241, 232, 0.25)';
    ctx.strokeStyle = borderStroke;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad + 0.75, topPad + 0.75, innerW - 1.5, innerH - 1.5);
  } else if (treatment === 'solid') {
    drawContainedStudioProduct(ctx, img, 96, 250, W - 192, H - 440, {
      crop: selectedProduct?.crop,
      zoom: poster.imageScale,
      offsetYPercent: poster.imageOffsetY,
      rounded: 12,
    });
  } else {
    drawCoverImage(ctx, img, 0, 0, W, H, {
      crop: selectedProduct?.crop,
      zoom: poster.imageScale,
      offsetYPercent: poster.imageOffsetY,
    });

    if (treatment === 'wash') {
      ctx.save();
      ctx.fillStyle = rgba(poster.backgroundColor, 0.26);
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }
}

function drawSubtleLegibilityScrim(ctx: CanvasRenderingContext2D, poster: PosterConfig): void {
  if (!poster.text.showAllText) return;
  if (poster.backgroundTreatment !== 'natural') return;

  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;

  if (poster.layoutId === 'winter-campaign') {
    const topGrad = ctx.createLinearGradient(0, 0, 0, 310);
    topGrad.addColorStop(0, 'rgba(247, 241, 232, 0.85)');
    topGrad.addColorStop(0.65, 'rgba(247, 241, 232, 0.38)');
    topGrad.addColorStop(1, 'rgba(247, 241, 232, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 310);

    const botGrad = ctx.createLinearGradient(0, H - 150, 0, H);
    botGrad.addColorStop(0, 'rgba(20, 18, 17, 0)');
    botGrad.addColorStop(0.55, 'rgba(20, 18, 17, 0.68)');
    botGrad.addColorStop(1, 'rgba(20, 18, 17, 0.88)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 150, W, 150);
  } else if (poster.layoutId === 'the-gift') {
    const topGrad = ctx.createLinearGradient(0, 0, 0, 300);
    topGrad.addColorStop(0, 'rgba(247, 241, 232, 0.68)');
    topGrad.addColorStop(1, 'rgba(247, 241, 232, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 300);

    const botGrad = ctx.createLinearGradient(0, H - 135, 0, H);
    botGrad.addColorStop(0, 'rgba(247, 241, 232, 0)');
    botGrad.addColorStop(0.58, 'rgba(247, 241, 232, 0.78)');
    botGrad.addColorStop(1, 'rgba(247, 241, 232, 0.95)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 135, W, 135);
  } else if (poster.layoutId === 'sibling-campaign') {
    const botGrad = ctx.createLinearGradient(0, H - 110, 0, H);
    botGrad.addColorStop(0, 'rgba(24, 52, 118, 0)');
    botGrad.addColorStop(0.65, 'rgba(24, 52, 118, 0.62)');
    botGrad.addColorStop(1, 'rgba(24, 52, 118, 0.86)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 110, W, 110);
  } else if (poster.layoutId === 'shopping-day') {
    const botGrad = ctx.createLinearGradient(0, H - 120, 0, H);
    botGrad.addColorStop(0, 'rgba(130, 18, 32, 0)');
    botGrad.addColorStop(1, 'rgba(130, 18, 32, 0.42)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 120, W, 120);
  } else if (poster.layoutId === 'wh-editorial-photo-rush') {
    const topGrad = ctx.createLinearGradient(0, 0, 0, 520);
    topGrad.addColorStop(0, 'rgba(255, 253, 248, 0.86)');
    topGrad.addColorStop(0.68, 'rgba(255, 253, 248, 0.68)');
    topGrad.addColorStop(1, 'rgba(255, 253, 248, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 520);
  }
}

function drawBrandLogoSync(
  ctx: CanvasRenderingContext2D,
  poster: PosterConfig,
  logoImg: HTMLImageElement | null
): void {
  const { logo } = poster;
  if (!logo.dataUrl || !logoImg) return;

  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;
  const baseMaxW = 210 * logo.scale;
  const baseMaxH = 160 * logo.scale;
  const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);

  let drawW = baseMaxW;
  let drawH = drawW / aspect;
  if (drawH > baseMaxH) {
    drawH = baseMaxH;
    drawW = drawH * aspect;
  }

  const isFramed = poster.backgroundTreatment === 'framed';
  const marginX = isFramed ? Math.max(66, poster.frameWidth + 24) : 58;
  const marginY =
    poster.layoutId === 'minimal-paint-splash'
      ? 280
      : poster.layoutId === 'joy-balloon-burst'
        ? 250
        : poster.layoutId === 'wh-gates-open' ||
            poster.layoutId === 'wh-cart-sprint' ||
            poster.layoutId === 'wh-cobalt-rush' ||
            poster.layoutId === 'wh-red-ribbon-rush' ||
            poster.layoutId === 'wh-editorial-photo-rush'
          ? 34
          : poster.layoutId === 'wh-giant-50-crates' ||
              poster.layoutId === 'wh-isometric-rush' ||
              poster.layoutId === 'wh-forklift-50'
            ? 42
            : poster.layoutId === 'joy-lollipop-carnival'
              ? 38
              : poster.layoutId === 'joy-balloon-clouds' ||
                  poster.layoutId === 'joy-cotton-candy' ||
                  poster.layoutId === 'joy-candy-land' ||
                  poster.layoutId === 'joy-gummy-jelly' ||
                  poster.layoutId === 'joy-rainbow-bubbles'
                ? 44
                : isFramed
                  ? Math.max(64, poster.frameWidth + 22)
                  : 52;

  let x = (W - drawW) / 2;
  let y = marginY;

  switch (logo.position) {
    case 'top-left':
      x = marginX;
      y = marginY;
      break;
    case 'top-center':
      x = (W - drawW) / 2;
      y = marginY;
      break;
    case 'top-right':
      x = W - marginX - drawW;
      y = marginY;
      break;
    case 'bottom-center':
      x = (W - drawW) / 2;
      y = H - marginY - drawH - 36;
      break;
  }

  ctx.save();
  ctx.globalAlpha = logo.opacity;
  // Subtle refined studio shadow so the authentic splash logo integrates cleanly on crimson/cobalt & light backdrops
  ctx.shadowColor = isLightColor(poster.backgroundColor)
    ? 'rgba(28, 25, 23, 0.12)'
    : 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(logoImg, x, y, drawW, drawH);
  ctx.restore();
}

function drawEditorialTypography(ctx: CanvasRenderingContext2D, poster: PosterConfig): void {
  const { text, logo } = poster;
  if (!text.showAllText) return;

  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;
  const fonts = getFontSpec(text.typographyPreset);

  const isRightColumnHero =
    poster.layoutId === 'product-hero' && text.offsetX >= 52 && text.align === 'left';
  const anchorX = (text.offsetX / 100) * W;
  const anchorY = (text.offsetY / 100) * H;

  const hasTopLeftLogo = Boolean(logo.dataUrl) && logo.position === 'top-left' && text.offsetY < 26;
  const hasTopRightLogo = Boolean(logo.dataUrl) && logo.position === 'top-right' && text.offsetY < 26;

  let maxBlockWidth: number;
  if (isRightColumnHero) {
    maxBlockWidth = Math.max(260, W - anchorX - 48);
  } else if (text.align === 'center') {
    maxBlockWidth = Math.min(940, W - 110);
  } else if (text.align === 'right') {
    const leftClearance = hasTopLeftLogo ? 270 : 64;
    maxBlockWidth = Math.max(380, Math.min(735, anchorX - leftClearance));
  } else {
    const rightClearance = hasTopRightLogo ? 270 : 64;
    maxBlockWidth = Math.max(380, Math.min(735, W - anchorX - rightClearance));
  }

  const textColor = text.textColor;
  const accentColor = text.accentColor;

  ctx.save();
  ctx.textBaseline = 'top';

  let cursorY = anchorY;

  // 1. Discreet Brand Eyebrow + High-Impact Solid Countdown Badge
  const hasHeadline = text.showHeadline && text.headline.trim().length > 0;
  const hasCountdown = text.showCountdown && text.countdown.trim().length > 0;

  if (hasHeadline) {
    const headlineSize = Math.round(19 * text.headlineScale);
    const tracking = Math.round(headlineSize * text.letterSpacing);
    ctx.font = `${fonts.kickerWeight} ${headlineSize}px ${fonts.kickerFamily}`;
    ctx.fillStyle = rgba(textColor, 0.85);

    const lines = wrapTrackedText(ctx, text.headline.toUpperCase(), maxBlockWidth, tracking);
    for (const line of lines) {
      drawTrackedLine(ctx, line, anchorX, cursorY, text.align, tracking);
      cursorY += headlineSize * 1.24;
    }
    cursorY += hasCountdown ? 8 : 10;
  }

  if (hasCountdown) {
    const pillFontSize = Math.round(27 * Math.max(0.84, text.headlineScale));
    const pillTracking = Math.round(pillFontSize * 0.11);
    ctx.font = `800 ${pillFontSize}px "Montserrat", "Manrope", sans-serif`;
    const badgeLabel = text.countdown.toUpperCase();
    const labelW = measureTrackedWidth(ctx, badgeLabel, pillTracking);
    const padX = Math.round(pillFontSize * 0.92);
    const padY = Math.round(pillFontSize * 0.44);
    const pillW = labelW + padX * 2;
    const pillH = pillFontSize + padY * 2;

    let pillX = anchorX;
    if (text.align === 'center') pillX = anchorX - pillW / 2;
    else if (text.align === 'right') pillX = anchorX - pillW;

    const darkBg = !isLightColor(poster.backgroundColor);
    const pillFill = accentColor;
    const pillTextColor = isLightColor(accentColor) ? '#1B1416' : '#FFFDF9';

    ctx.save();
    ctx.shadowColor = darkBg ? 'rgba(0, 0, 0, 0.28)' : rgba(accentColor, 0.26);
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.roundRect(pillX, cursorY, pillW, pillH, 999);
    ctx.fillStyle = pillFill;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = pillTextColor;
    ctx.textBaseline = 'middle';
    drawTrackedLine(
      ctx,
      badgeLabel,
      pillX + pillW / 2,
      cursorY + pillH / 2 + 1,
      'center',
      pillTracking
    );
    ctx.restore();

    cursorY += pillH + 18;
  } else if (hasHeadline) {
    const ruleW = isRightColumnHero ? 54 : 58;
    let ruleX = anchorX;
    if (text.align === 'center') ruleX = anchorX - ruleW / 2;
    else if (text.align === 'right') ruleX = anchorX - ruleW;

    ctx.fillStyle = accentColor;
    ctx.fillRect(ruleX, cursorY, ruleW, 2.5);
    cursorY += 16;
  }

  // 2. Monumental Primary Discount / 50% Sale Callout
  if (text.showDiscount && text.discount.trim()) {
    const isMinimalHero =
      poster.layoutId === 'wh-gates-open' ||
      poster.layoutId === 'wh-cart-sprint' ||
      poster.layoutId === 'wh-isometric-rush' ||
      poster.layoutId === 'wh-cobalt-rush' ||
      poster.layoutId === 'wh-red-ribbon-rush' ||
      poster.layoutId === 'wh-editorial-photo-rush' ||
      poster.layoutId === 'joy-balloon-burst' ||
      poster.layoutId === 'joy-cotton-cloud-sky' ||
      poster.layoutId === 'minimal-kinetic-crimson' ||
      poster.layoutId === 'minimal-cobalt-pop' ||
      poster.layoutId === 'minimal-paint-splash' ||
      poster.layoutId === 'minimal-silk-ribbon';
    const isMinimalSculpture =
      poster.layoutId === 'wh-giant-50-crates' ||
      poster.layoutId === 'wh-forklift-50' ||
      poster.layoutId === 'joy-balloon-clouds' ||
      poster.layoutId === 'joy-rainbow-bubbles' ||
      poster.layoutId === 'joy-cotton-candy' ||
      poster.layoutId === 'joy-candy-land' ||
      poster.layoutId === 'joy-gummy-jelly' ||
      poster.layoutId === 'joy-lollipop-carnival' ||
      poster.layoutId === 'minimal-cobalt-3d' ||
      poster.layoutId === 'minimal-crimson-foil' ||
      poster.layoutId === 'minimal-gold-obsidian' ||
      poster.layoutId === 'minimal-cloud-3d';

    const baseDiscount =
      poster.layoutId === 'wh-isometric-rush'
        ? 78
        : poster.layoutId === 'wh-gates-open' ||
            poster.layoutId === 'wh-cart-sprint' ||
            poster.layoutId === 'wh-cobalt-rush' ||
            poster.layoutId === 'wh-red-ribbon-rush' ||
            poster.layoutId === 'wh-editorial-photo-rush'
          ? 84
          : poster.layoutId === 'joy-cotton-cloud-sky'
            ? 92
            : poster.layoutId === 'joy-balloon-burst'
              ? 84
              : poster.layoutId === 'joy-candy-land' ||
                  poster.layoutId === 'joy-lollipop-carnival'
                ? 106
                : poster.layoutId === 'joy-gummy-jelly'
                  ? 96
                  : poster.layoutId === 'minimal-kinetic-crimson'
                    ? 92
                    : poster.layoutId === 'minimal-cobalt-pop'
                      ? 96
                      : poster.layoutId === 'minimal-paint-splash'
                        ? 80
                        : poster.layoutId === 'minimal-silk-ribbon'
                          ? 88
                          : isMinimalSculpture
                            ? 94
                            : poster.layoutId === 'product-collection'
                              ? 76
                              : poster.layoutId === 'product-hero'
                                ? 64
                                : poster.layoutId === 'shopping-day'
                                  ? 80
                                  : poster.layoutId === 'sibling-campaign'
                                    ? 72
                                    : 80;
    const discountSize = Math.round(baseDiscount * text.discountScale);

    const rawLines = text.discount
      .toUpperCase()
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const useSalePillOnWord =
      poster.layoutId === 'wh-gates-open' ||
      poster.layoutId === 'wh-cart-sprint' ||
      poster.layoutId === 'wh-giant-50-crates' ||
      poster.layoutId === 'wh-isometric-rush' ||
      poster.layoutId === 'wh-cobalt-rush' ||
      poster.layoutId === 'wh-forklift-50' ||
      poster.layoutId === 'wh-red-ribbon-rush' ||
      poster.layoutId === 'wh-editorial-photo-rush' ||
      poster.layoutId === 'joy-balloon-clouds' ||
      poster.layoutId === 'joy-rainbow-bubbles' ||
      poster.layoutId === 'joy-cotton-candy' ||
      poster.layoutId === 'joy-balloon-burst' ||
      poster.layoutId === 'joy-cotton-cloud-sky' ||
      poster.layoutId === 'minimal-kinetic-crimson' ||
      poster.layoutId === 'minimal-paint-splash' ||
      poster.layoutId === 'minimal-cloud-3d';

    // Group consecutive non-percentage lines into a single sleek pill when pill mode is active
    const pillLinesBuffer: string[] = [];
    const flushPillBuffer = () => {
      if (pillLinesBuffer.length === 0) return;
      const isMultiLinePill = pillLinesBuffer.length > 1;
      const longestLen = Math.max(...pillLinesBuffer.map((l) => l.length));
      const basePillSize = isMultiLinePill
        ? poster.layoutId === 'joy-balloon-burst'
          ? 31
          : 35
        : longestLen > 14
          ? 38
          : Math.round(discountSize * 0.68);
      const pillFontSize = Math.round(basePillSize * text.discountScale);
      const pillTrack = Math.round(pillFontSize * (longestLen > 14 ? 0.06 : 0.16));
      ctx.font = `800 ${pillFontSize}px "Montserrat", "Manrope", sans-serif`;

      const maxLineW = Math.max(
        ...pillLinesBuffer.map((l) => measureTrackedWidth(ctx, l, pillTrack))
      );
      const padX = Math.round(pillFontSize * (isMultiLinePill ? 1.15 : 1.05));
      const padY = Math.round(pillFontSize * (isMultiLinePill ? 0.56 : 0.52));
      const lineGap = Math.round(pillFontSize * 0.28);
      const pillW = Math.min(W - 84, maxLineW + padX * 2);
      const pillH =
        pillLinesBuffer.length * pillFontSize +
        (pillLinesBuffer.length - 1) * lineGap +
        padY * 2;
      const pillRadius = isMultiLinePill ? Math.round(pillH * 0.32) : 999;

      let pillX = anchorX;
      if (text.align === 'center') pillX = anchorX - pillW / 2;
      else if (text.align === 'right') pillX = anchorX - pillW;

      const pillFill = accentColor;
      const pillText = isLightColor(accentColor)
        ? poster.layoutId === 'joy-cotton-cloud-sky' ||
          poster.layoutId === 'wh-cobalt-rush'
          ? '#133185'
          : '#780A19'
        : '#FFFDF8';

      ctx.save();
      ctx.shadowColor = isLightColor(poster.backgroundColor)
        ? rgba(accentColor, 0.32)
        : 'rgba(0, 0, 0, 0.34)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 12;
      ctx.beginPath();
      ctx.roundRect(pillX, cursorY, pillW, pillH, pillRadius);
      ctx.fillStyle = pillFill;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.fillStyle = pillText;
      ctx.textBaseline = 'middle';
      const contentH =
        pillLinesBuffer.length * pillFontSize +
        (pillLinesBuffer.length - 1) * lineGap;
      let lineCenterY = cursorY + (pillH - contentH) / 2 + pillFontSize / 2 + 1;
      for (const pl of pillLinesBuffer) {
        drawTrackedLine(ctx, pl, pillX + pillW / 2, lineCenterY, 'center', pillTrack);
        lineCenterY += pillFontSize + lineGap;
      }
      ctx.restore();

      cursorY += pillH + 16;
      pillLinesBuffer.length = 0;
    };

    for (let li = 0; li < rawLines.length; li++) {
      const rawLine = rawLines[li];
      const isHeroPercent = /^-?\d+%$/.test(rawLine);

      if (isHeroPercent) {
        flushPillBuffer();
        const heroMultiplier =
          poster.layoutId === 'wh-isometric-rush'
            ? 1.92
            : poster.layoutId === 'wh-gates-open' ||
                poster.layoutId === 'wh-cart-sprint' ||
                poster.layoutId === 'wh-cobalt-rush' ||
                poster.layoutId === 'wh-red-ribbon-rush' ||
                poster.layoutId === 'wh-editorial-photo-rush'
              ? 2.35
              : poster.layoutId === 'joy-cotton-cloud-sky'
                ? 3.15
                : poster.layoutId === 'joy-balloon-burst'
                  ? 2.85
                  : poster.layoutId === 'minimal-kinetic-crimson'
                    ? 3.35
                    : poster.layoutId === 'minimal-cobalt-pop'
                      ? 3.5
                      : poster.layoutId === 'minimal-paint-splash'
                        ? 2.85
                        : poster.layoutId === 'minimal-silk-ribbon'
                          ? 2.55
                          : 1.72;
        const lineSize = Math.round(discountSize * heroMultiplier);
        const lineTracking = Math.round(lineSize * -0.02);

        ctx.save();
        ctx.font = `${fonts.displayWeight} ${lineSize}px ${fonts.displayFamily}`;
        if (
          poster.layoutId === 'joy-cotton-cloud-sky' ||
          poster.layoutId === 'wh-gates-open'
        ) {
          ctx.shadowColor = 'rgba(22, 68, 152, 0.38)';
          ctx.shadowBlur = 32;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 14;
          ctx.fillStyle = '#FFFFFF';
        } else if (poster.layoutId === 'wh-cobalt-rush') {
          ctx.shadowColor = 'rgba(4, 18, 66, 0.45)';
          ctx.shadowBlur = 32;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 14;
          ctx.fillStyle = '#FFFFFF';
        } else if (poster.layoutId === 'wh-red-ribbon-rush') {
          ctx.shadowColor = 'rgba(72, 4, 14, 0.46)';
          ctx.shadowBlur = 32;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 14;
          ctx.fillStyle = '#FFFFFF';
        } else if (
          poster.layoutId === 'wh-cart-sprint' ||
          poster.layoutId === 'wh-editorial-photo-rush' ||
          poster.layoutId === 'wh-isometric-rush'
        ) {
          ctx.shadowColor = 'rgba(20, 34, 78, 0.16)';
          ctx.shadowBlur = 22;
          ctx.shadowOffsetY = 8;
          ctx.fillStyle = textColor;
        } else if (poster.layoutId === 'joy-balloon-burst') {
          ctx.shadowColor = 'rgba(20, 44, 128, 0.16)';
          ctx.shadowBlur = 24;
          ctx.shadowOffsetY = 10;
          ctx.fillStyle = textColor;
        } else if (poster.layoutId === 'minimal-cobalt-pop') {
          ctx.shadowColor = '#0E235C';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetX = 10;
          ctx.shadowOffsetY = 12;
          ctx.fillStyle = '#FFFDF8';
        } else if (poster.layoutId === 'minimal-kinetic-crimson') {
          ctx.shadowColor = 'rgba(72, 4, 14, 0.42)';
          ctx.shadowBlur = 32;
          ctx.shadowOffsetY = 14;
          ctx.fillStyle = textColor;
        } else if (poster.layoutId === 'minimal-silk-ribbon') {
          ctx.fillStyle = accentColor;
        } else if (poster.layoutId === 'minimal-paint-splash') {
          ctx.shadowColor = 'rgba(20, 19, 22, 0.12)';
          ctx.shadowBlur = 24;
          ctx.shadowOffsetY = 8;
          ctx.fillStyle = textColor;
        } else {
          ctx.fillStyle = isLightColor(poster.backgroundColor) ? accentColor : textColor;
        }

        drawTrackedLine(ctx, rawLine, anchorX, cursorY, text.align, lineTracking);
        ctx.restore();

        cursorY += lineSize * (isMinimalHero ? 0.96 : 0.96);
        if (poster.layoutId === 'minimal-cobalt-pop') {
          cursorY = Math.max(cursorY, Math.round(H * 0.745));
        } else if (useSalePillOnWord) {
          cursorY += 20;
        }
        continue;
      }

      if (useSalePillOnWord) {
        pillLinesBuffer.push(rawLine);
        continue;
      }

      ctx.save();
      const effectiveSize =
        isMinimalSculpture && rawLine.length > 10
          ? Math.round(52 * text.discountScale)
          : isMinimalSculpture && rawLines.length > 1
            ? Math.round(52 * text.discountScale)
            : discountSize;
      const effectiveTracking = Math.round(
        effectiveSize * (isMinimalSculpture && rawLine.length > 10 ? 0.06 : isMinimalSculpture ? 0.1 : 0.022)
      );
      ctx.font = `${fonts.displayWeight} ${effectiveSize}px ${fonts.displayFamily}`;
      if (poster.layoutId === 'minimal-cobalt-pop') {
        ctx.fillStyle = '#133075';
      } else {
        ctx.fillStyle = textColor;
      }
      if (poster.layoutId === 'joy-lollipop-carnival') {
        ctx.shadowColor = 'rgba(7, 20, 72, 0.45)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;
      } else if (poster.layoutId === 'joy-candy-land' || poster.layoutId === 'joy-gummy-jelly') {
        ctx.shadowColor = 'rgba(20, 28, 48, 0.14)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
      } else if (!isLightColor(poster.backgroundColor) && poster.layoutId !== 'minimal-cobalt-pop') {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = 20;
        ctx.shadowOffsetY = 6;
      }

      const wrapped = wrapTrackedText(ctx, rawLine, maxBlockWidth, effectiveTracking);
      for (const line of wrapped) {
        drawTrackedLine(ctx, line, anchorX, cursorY, text.align, effectiveTracking);
        cursorY += effectiveSize * 1.14;
      }
      ctx.restore();
    }
    flushPillBuffer();
    cursorY += 12;
  }

  // 3. Subtitle placement
  const placeSubtitleAtBottom =
    !isRightColumnHero &&
    text.offsetY < 45 &&
    poster.layoutId === 'product-collection';

  if (text.showSubtitle && text.subtitle.trim()) {
    const subtitleSize = Math.round(
      (fonts.subtitleItalic ? 24 : 17) * text.subtitleScale
    );
    const subTracking = fonts.subtitleItalic
      ? Math.round(subtitleSize * 0.02)
      : Math.round(subtitleSize * 0.04);
    const stylePrefix = fonts.subtitleItalic ? 'italic ' : '';

    ctx.font = `${stylePrefix}500 ${subtitleSize}px ${fonts.subtitleFamily}`;
    const subtitleDisplay = text.subtitle;

    if (placeSubtitleAtBottom) {
      const bottomSubColor =
        poster.backgroundTreatment === 'framed'
          ? isLightColor(poster.backgroundColor)
            ? '#1C1917'
            : '#F7F1E8'
          : textColor;
      ctx.fillStyle = rgba(bottomSubColor, 0.92);

      const lines = wrapTrackedText(ctx, subtitleDisplay, W - 140, subTracking);
      const lineStep = subtitleSize * 1.32;
      const totalH = lines.length * lineStep;
      let y = H - 116 - totalH;
      for (const line of lines) {
        drawTrackedLine(ctx, line, W / 2, y, 'center', subTracking);
        y += lineStep;
      }
    } else {
      ctx.fillStyle = rgba(textColor, 0.92);
      const lines = wrapTrackedText(ctx, subtitleDisplay, maxBlockWidth, subTracking);
      for (const line of lines) {
        drawTrackedLine(ctx, line, anchorX, cursorY, text.align, subTracking);
        cursorY += subtitleSize * 1.3;
      }
    }
  }

  // 4. Multi-line Footer cleanly anchored along bottom safe margin (matching Poster 01's 2-line rhythm)
  if (text.showFooter && text.footer.trim()) {
    const footerSize = 15;
    const footerTracking = 1.0;
    ctx.font = `600 ${footerSize}px "Manrope", sans-serif`;

    const footerColor =
      poster.backgroundTreatment === 'framed'
        ? isLightColor(poster.backgroundColor)
          ? '#1C1917'
          : '#F7F1E8'
        : poster.layoutId === 'winter-campaign'
          ? '#F7F1E8'
          : textColor;

    ctx.fillStyle = rgba(footerColor, 0.9);
    const footerLines = text.footer
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const lineH = 24;
    const totalFooterH = footerLines.length * lineH;
    const bottomAnchor =
      poster.backgroundTreatment === 'framed'
        ? H - Math.max(30, Math.round((poster.frameWidth + 78 - totalFooterH) / 2))
        : H - 24;
    let fy = bottomAnchor - totalFooterH;
    for (const line of footerLines) {
      drawTrackedLine(ctx, line, W / 2, fy, 'center', footerTracking);
      fy += lineH;
    }
  }

  ctx.restore();
}

function drawEditorialGuides(ctx: CanvasRenderingContext2D): void {
  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;

  ctx.save();
  ctx.strokeStyle = 'rgba(232, 187, 79, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(54, 54, W - 108, H - 108);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 6]);
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo((W / 3) * i, 0);
    ctx.lineTo((W / 3) * i, H);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, (H / 3) * i);
    ctx.lineTo(W, (H / 3) * i);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Awaits all fonts & images FIRST, then performs a single atomic synchronous draw
 * using an absolute transform matrix so concurrent React effects can never compound ctx.scale.
 */
export async function renderPosterToCanvas(
  canvas: HTMLCanvasElement,
  poster: PosterConfig,
  customProducts: ProductAsset[],
  options: ExportOptions = { scale: 1, includeGuides: false }
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const selectedProduct = resolveProductAsset(poster, customProducts);

  const logoPromise = poster.logo.dataUrl
    ? loadImage(poster.logo.dataUrl).catch(() => null)
    : Promise.resolve<HTMLImageElement | null>(null);

  let mainImg: HTMLImageElement | null = null;
  let panelImgs: Array<HTMLImageElement | null> = [];

  const isPureVectorPoster =
    poster.layoutId === 'minimal-kinetic-crimson' ||
    poster.layoutId === 'minimal-cobalt-pop';

  if (poster.layoutId === 'product-collection') {
    const panelUrls = COLLECTION_PANELS.map((p, idx) =>
      idx === 0 && selectedProduct ? selectedProduct.url : p.url
    );
    panelImgs = await Promise.all(
      panelUrls.map((url) => loadImage(url).catch(() => null))
    );
  } else if (!isPureVectorPoster || selectedProduct) {
    const imgUrl = selectedProduct ? selectedProduct.url : poster.defaultArtworkUrl;
    mainImg = await loadImage(imgUrl).catch(() => null);
  }

  const logoImg = await logoPromise;

  const targetW = Math.round(POSTER_BASE_WIDTH * options.scale);
  const targetH = Math.round(POSTER_BASE_HEIGHT * options.scale);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(options.scale, 0, 0, options.scale, 0, 0);
  ctx.clearRect(0, 0, POSTER_BASE_WIDTH, POSTER_BASE_HEIGHT);

  if (poster.layoutId === 'product-collection') {
    drawCollectionPosterSync(ctx, poster, selectedProduct, panelImgs);
  } else if (poster.layoutId === 'minimal-kinetic-crimson' && !selectedProduct) {
    drawKineticCrimsonPosterSync(ctx, poster);
  } else if (poster.layoutId === 'minimal-cobalt-pop' && !selectedProduct) {
    drawCobaltPopPosterSync(ctx, poster);
  } else {
    drawPhotographicPosterSync(ctx, poster, selectedProduct, mainImg);
  }

  drawSubtleLegibilityScrim(ctx, poster);
  drawBrandLogoSync(ctx, poster, logoImg);
  drawEditorialTypography(ctx, poster);

  if (options.includeGuides) {
    drawEditorialGuides(ctx);
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
