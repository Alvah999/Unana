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

function getFontSpec(preset: TypographyPreset): FontSpec {
  switch (preset) {
    case 'couture':
      return {
        kickerFamily: '"DM Sans", sans-serif',
        displayFamily: '"Playfair Display", Georgia, serif',
        subtitleFamily: '"Cormorant Garamond", Georgia, serif',
        subtitleItalic: true,
        displayWeight: 700,
        kickerWeight: 500,
      };
    case 'editorial':
      return {
        kickerFamily: '"DM Sans", sans-serif',
        displayFamily: '"Playfair Display", Georgia, serif',
        subtitleFamily: '"DM Sans", sans-serif',
        subtitleItalic: false,
        displayWeight: 600,
        kickerWeight: 600,
      };
    case 'campaign':
      return {
        kickerFamily: '"DM Sans", sans-serif',
        displayFamily: '"Syne", "DM Sans", sans-serif',
        subtitleFamily: '"DM Sans", sans-serif',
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

function drawArtisticPaintSplashes(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w * 0.5;
  const cy = h * 0.54;

  const strokes: Array<{
    angle: number;
    length: number;
    width: number;
    color: string;
    alpha: number;
    offset: number;
  }> = [
    { angle: -2.45, length: 450, width: 64, color: '#B82032', alpha: 0.92, offset: 95 },
    { angle: -2.18, length: 390, width: 46, color: '#E8BB4F', alpha: 0.9, offset: 110 },
    { angle: -1.92, length: 350, width: 52, color: '#244B9B', alpha: 0.9, offset: 120 },
    { angle: -0.68, length: 440, width: 62, color: '#E8BB4F', alpha: 0.92, offset: 95 },
    { angle: -0.42, length: 420, width: 56, color: '#B82032', alpha: 0.92, offset: 105 },
    { angle: -0.95, length: 340, width: 44, color: '#244B9B', alpha: 0.88, offset: 115 },
    { angle: 2.48, length: 420, width: 60, color: '#244B9B', alpha: 0.92, offset: 95 },
    { angle: 2.18, length: 400, width: 48, color: '#E8BB4F', alpha: 0.9, offset: 105 },
    { angle: 2.75, length: 370, width: 46, color: '#B82032', alpha: 0.9, offset: 110 },
    { angle: 0.52, length: 430, width: 60, color: '#B82032', alpha: 0.92, offset: 95 },
    { angle: 0.82, length: 400, width: 50, color: '#244B9B', alpha: 0.9, offset: 100 },
    { angle: 0.28, length: 370, width: 42, color: '#E8BB4F', alpha: 0.92, offset: 115 },
  ];

  ctx.save();
  for (const s of strokes) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(s.angle);
    ctx.fillStyle = rgba(s.color, s.alpha);

    ctx.beginPath();
    ctx.moveTo(s.offset, -s.width * 0.28);
    ctx.bezierCurveTo(
      s.offset + s.length * 0.35,
      -s.width * 0.72,
      s.offset + s.length * 0.72,
      -s.width * 0.42,
      s.offset + s.length,
      0
    );
    ctx.bezierCurveTo(
      s.offset + s.length * 0.72,
      s.width * 0.46,
      s.offset + s.length * 0.3,
      s.width * 0.68,
      s.offset,
      s.width * 0.26
    );
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 6; i++) {
      const dist = s.offset + s.length * (0.62 + i * 0.09);
      const spread = (i % 2 === 0 ? 1 : -1) * (14 + i * 9);
      const radius = Math.max(3, 12 - i * 1.5);
      ctx.beginPath();
      ctx.arc(dist, spread, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function resolveProductAsset(
  poster: PosterConfig,
  customProducts: ProductAsset[]
): ProductAsset | null {
  if (poster.selectedProductId === 'campaign') return null;
  const all = [...PRODUCT_CATALOG, ...customProducts];
  return all.find((p) => p.id === poster.selectedProductId) ?? null;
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
  const startY = Math.round((H - totalGridHeight) / 2 + 28 + (poster.imageOffsetY / 100) * 180);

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
  ctx.moveTo(startX, startY - 28);
  ctx.lineTo(startX + gridWidth, startY - 28);
  ctx.stroke();

  const bottomDividerY = startY + totalGridHeight + (poster.showCollectionCaptions ? 34 : 28);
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
      ctx.font = '500 13px "DM Sans", sans-serif';
      ctx.fillStyle = lightBg ? 'rgba(28, 25, 23, 0.68)' : 'rgba(247, 241, 232, 0.78)';
      ctx.textBaseline = 'top';
      drawTrackedLine(ctx, `${panels[i].code}  ${panels[i].caption}`, px + 2, py + panelSize + 11, 'left', 1.6);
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

  if (usingCustomProduct) {
    if (poster.layoutId === 'artistic-product') {
      drawArtisticPaintSplashes(ctx, W, H);
      drawContainedStudioProduct(ctx, img, 175, 285, 730, 790, {
        crop: selectedProduct?.crop,
        zoom: poster.imageScale,
        offsetYPercent: poster.imageOffsetY,
        rounded: 18,
      });
      return;
    }
    if (poster.layoutId === 'product-hero') {
      drawContainedStudioProduct(ctx, img, 58, 170, 540, 990, {
        crop: selectedProduct?.crop,
        zoom: poster.imageScale,
        offsetYPercent: poster.imageOffsetY,
        rounded: 14,
      });
      return;
    }
    if (poster.layoutId === 'flat-lay') {
      drawContainedStudioProduct(ctx, img, 130, 270, 820, 810, {
        crop: selectedProduct?.crop,
        zoom: poster.imageScale,
        offsetYPercent: poster.imageOffsetY,
        rounded: 14,
      });
      return;
    }
  }

  const treatment = poster.backgroundTreatment;
  if (treatment === 'framed') {
    const pad = Math.max(20, poster.frameWidth);
    const topPad = pad;
    const bottomPad = pad + 44;
    const innerW = W - pad * 2;
    const innerH = H - topPad - bottomPad;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.16)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = poster.backgroundColor;
    ctx.fillRect(pad, topPad, innerW, innerH);
    ctx.restore();

    drawCoverImage(ctx, img, pad, topPad, innerW, innerH, {
      crop: selectedProduct?.crop,
      zoom: poster.imageScale,
      offsetYPercent: poster.imageOffsetY,
    });

    const borderStroke = isLightColor(poster.backgroundColor)
      ? 'rgba(28, 25, 23, 0.12)'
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
  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;

  if (poster.backgroundTreatment !== 'natural') return;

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
    const topGrad = ctx.createLinearGradient(0, 0, 0, 290);
    topGrad.addColorStop(0, 'rgba(247, 241, 232, 0.65)');
    topGrad.addColorStop(1, 'rgba(247, 241, 232, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 290);

    const botGrad = ctx.createLinearGradient(0, H - 135, 0, H);
    botGrad.addColorStop(0, 'rgba(247, 241, 232, 0)');
    botGrad.addColorStop(0.6, 'rgba(247, 241, 232, 0.72)');
    botGrad.addColorStop(1, 'rgba(247, 241, 232, 0.92)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 135, W, 135);
  } else if (poster.layoutId === 'artistic-product') {
    const topGrad = ctx.createLinearGradient(0, 0, 0, 250);
    topGrad.addColorStop(0, 'rgba(250, 246, 239, 0.96)');
    topGrad.addColorStop(0.62, 'rgba(250, 246, 239, 0.78)');
    topGrad.addColorStop(1, 'rgba(250, 246, 239, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 250);

    const botGrad = ctx.createLinearGradient(0, H - 185, 0, H);
    botGrad.addColorStop(0, 'rgba(250, 246, 239, 0)');
    botGrad.addColorStop(0.45, 'rgba(250, 246, 239, 0.82)');
    botGrad.addColorStop(1, 'rgba(250, 246, 239, 0.96)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 185, W, 185);
  } else if (poster.layoutId === 'campaign-50') {
    const botGrad = ctx.createLinearGradient(0, H - 125, 0, H);
    botGrad.addColorStop(0, 'rgba(130, 18, 32, 0)');
    botGrad.addColorStop(0.65, 'rgba(130, 18, 32, 0.65)');
    botGrad.addColorStop(1, 'rgba(130, 18, 32, 0.88)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 125, W, 125);
  } else if (poster.layoutId === 'sibling-campaign') {
    const botGrad = ctx.createLinearGradient(0, H - 110, 0, H);
    botGrad.addColorStop(0, 'rgba(24, 52, 118, 0)');
    botGrad.addColorStop(0.65, 'rgba(24, 52, 118, 0.68)');
    botGrad.addColorStop(1, 'rgba(24, 52, 118, 0.88)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 110, W, 110);
  } else if (poster.layoutId === 'shopping-day') {
    const botGrad = ctx.createLinearGradient(0, H - 120, 0, H);
    botGrad.addColorStop(0, 'rgba(130, 18, 32, 0)');
    botGrad.addColorStop(1, 'rgba(130, 18, 32, 0.35)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 120, W, 120);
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
  const baseMaxW = 190 * logo.scale;
  const baseMaxH = 84 * logo.scale;
  const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);

  let drawW = baseMaxW;
  let drawH = drawW / aspect;
  if (drawH > baseMaxH) {
    drawH = baseMaxH;
    drawW = drawH * aspect;
  }

  const margin = 56;
  let x = (W - drawW) / 2;
  let y = margin;

  switch (logo.position) {
    case 'top-left':
      x = margin;
      y = margin;
      break;
    case 'top-center':
      x = (W - drawW) / 2;
      y = margin - 6;
      break;
    case 'top-right':
      x = W - margin - drawW;
      y = margin;
      break;
    case 'bottom-center':
      x = (W - drawW) / 2;
      y = H - margin - drawH - 32;
      break;
  }

  ctx.save();
  ctx.globalAlpha = logo.opacity;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(logoImg, x, y, drawW, drawH);
  ctx.restore();
}

function drawEditorialTypography(ctx: CanvasRenderingContext2D, poster: PosterConfig): void {
  const { text } = poster;
  if (!text.showAllText) return;

  const W = POSTER_BASE_WIDTH;
  const H = POSTER_BASE_HEIGHT;
  const fonts = getFontSpec(text.typographyPreset);

  const isRightColumnHero =
    poster.layoutId === 'product-hero' && text.offsetX >= 52 && text.align === 'left';
  const anchorX = (text.offsetX / 100) * W;
  const anchorY = (text.offsetY / 100) * H;

  const maxBlockWidth = isRightColumnHero
    ? Math.max(260, W - anchorX - 64)
    : text.align === 'center'
      ? Math.min(920, W - 120)
      : Math.max(360, W - Math.max(anchorX, 72) - 72);

  const textColor = text.textColor;
  const accentColor = text.accentColor;

  ctx.save();
  ctx.textBaseline = 'top';

  let cursorY = anchorY;

  // 1. Promotional Headline
  if (text.showHeadline && text.headline.trim()) {
    const headlineSize = Math.round(25 * text.headlineScale);
    const tracking = Math.round(headlineSize * text.letterSpacing);
    ctx.font = `${fonts.kickerWeight} ${headlineSize}px ${fonts.kickerFamily}`;
    ctx.fillStyle = textColor;

    const lines = wrapTrackedText(ctx, text.headline.toUpperCase(), maxBlockWidth, tracking);
    for (const line of lines) {
      drawTrackedLine(ctx, line, anchorX, cursorY, text.align, tracking);
      cursorY += headlineSize * 1.32;
    }

    const ruleW = isRightColumnHero ? 56 : 58;
    let ruleX = anchorX;
    if (text.align === 'center') ruleX = anchorX - ruleW / 2;
    else if (text.align === 'right') ruleX = anchorX - ruleW;

    cursorY += 6;
    ctx.fillStyle = accentColor;
    ctx.fillRect(ruleX, cursorY, ruleW, 2.5);
    cursorY += 16;
  }

  // 2. Discount Callout
  if (text.showDiscount && text.discount.trim()) {
    const baseDiscount =
      poster.layoutId === 'product-collection'
        ? 52
        : poster.layoutId === 'product-hero'
          ? 62
          : poster.layoutId === 'shopping-day' || poster.layoutId === 'sibling-campaign'
            ? 64
            : 60;
    const discountSize = Math.round(baseDiscount * text.discountScale);
    const discountTracking = Math.round(discountSize * 0.03);

    ctx.font = `${fonts.displayWeight} ${discountSize}px ${fonts.displayFamily}`;
    ctx.fillStyle = textColor;

    const lines = wrapTrackedText(ctx, text.discount.toUpperCase(), maxBlockWidth, discountTracking);
    for (const line of lines) {
      drawTrackedLine(ctx, line, anchorX, cursorY, text.align, discountTracking);
      cursorY += discountSize * 1.06;
    }
    cursorY += 10;
  }

  // 3. Subtitle placement:
  // Only place subtitle at the bottom on clean studio product spreads (05, 07, 10)
  // where the bottom surface is open studio paper — NEVER over 3D props or full-body figures.
  const placeSubtitleAtBottom =
    !isRightColumnHero &&
    text.offsetY < 45 &&
    (poster.layoutId === 'product-collection' ||
      poster.layoutId === 'flat-lay' ||
      poster.layoutId === 'artistic-product');

  if (text.showSubtitle && text.subtitle.trim()) {
    const subtitleSize = Math.round(
      (fonts.subtitleItalic ? 25 : 17) * text.subtitleScale
    );
    const subTracking = fonts.subtitleItalic
      ? Math.round(subtitleSize * 0.035)
      : Math.round(subtitleSize * 0.14);
    const stylePrefix = fonts.subtitleItalic ? 'italic ' : '';

    ctx.font = `${stylePrefix}500 ${subtitleSize}px ${fonts.subtitleFamily}`;
    const subtitleDisplay = fonts.subtitleItalic
      ? text.subtitle
      : text.subtitle.toUpperCase();

    if (placeSubtitleAtBottom) {
      const bottomSubColor =
        poster.backgroundTreatment === 'framed'
          ? isLightColor(poster.backgroundColor)
            ? '#1C1917'
            : '#F7F1E8'
          : textColor;
      ctx.fillStyle = rgba(bottomSubColor, 0.92);

      const subY =
        poster.layoutId === 'product-collection'
          ? H - 140
          : poster.backgroundTreatment === 'framed'
            ? H - 116
            : H - 122;
      const lines = wrapTrackedText(ctx, subtitleDisplay, W - 160, subTracking);
      let y = subY - (lines.length - 1) * (subtitleSize * 1.25);
      for (const line of lines) {
        drawTrackedLine(ctx, line, W / 2, y, 'center', subTracking);
        y += subtitleSize * 1.26;
      }
    } else {
      ctx.fillStyle = rgba(textColor, 0.9);
      const lines = wrapTrackedText(ctx, subtitleDisplay, maxBlockWidth, subTracking);
      for (const line of lines) {
        drawTrackedLine(ctx, line, anchorX, cursorY, text.align, subTracking);
        cursorY += subtitleSize * 1.28;
      }
    }
  }

  // 4. Footer cleanly anchored along bottom safe margin
  if (text.showFooter && text.footer.trim()) {
    const footerSize = 13;
    const footerTracking = 3.0;
    ctx.font = `500 ${footerSize}px "DM Sans", sans-serif`;

    const footerColor =
      poster.layoutId === 'winter-campaign' && poster.backgroundTreatment === 'natural'
        ? '#F7F1E8'
        : poster.backgroundTreatment === 'framed'
          ? isLightColor(poster.backgroundColor)
            ? '#1C1917'
            : '#F7F1E8'
          : textColor;

    ctx.fillStyle = rgba(footerColor, 0.86);
    const footerY = H - 44;
    drawTrackedLine(ctx, text.footer.toUpperCase(), W / 2, footerY, 'center', footerTracking);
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

  // Preload every image required for this poster BEFORE touching the canvas context
  const logoPromise = poster.logo.dataUrl
    ? loadImage(poster.logo.dataUrl).catch(() => null)
    : Promise.resolve<HTMLImageElement | null>(null);

  let mainImg: HTMLImageElement | null = null;
  let panelImgs: Array<HTMLImageElement | null> = [];

  if (poster.layoutId === 'product-collection') {
    const panelUrls = COLLECTION_PANELS.map((p, idx) =>
      idx === 0 && selectedProduct ? selectedProduct.url : p.url
    );
    panelImgs = await Promise.all(
      panelUrls.map((url) => loadImage(url).catch(() => null))
    );
  } else {
    const imgUrl = selectedProduct ? selectedProduct.url : poster.defaultArtworkUrl;
    mainImg = await loadImage(imgUrl).catch(() => null);
  }

  const logoImg = await logoPromise;

  // Synchronous atomic draw with absolute transform matrix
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
