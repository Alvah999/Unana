export type BrandColorHex =
  | '#B82032'
  | '#F7F1E8'
  | '#F2DCE0'
  | '#244B9B'
  | '#E8BB4F'
  | string;

export type TypographyPreset = 'couture' | 'editorial' | 'campaign';

export type BackgroundTreatment = 'natural' | 'framed' | 'wash' | 'solid';

export type TextAlignment = 'left' | 'center' | 'right';

export type LogoPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-center';

export type PosterLayoutId =
  | 'wh-gates-open'
  | 'wh-cart-sprint'
  | 'wh-giant-50-crates'
  | 'wh-isometric-rush'
  | 'wh-cobalt-rush'
  | 'wh-forklift-50'
  | 'wh-red-ribbon-rush'
  | 'wh-editorial-photo-rush'
  | 'joy-balloon-clouds'
  | 'joy-rainbow-bubbles'
  | 'joy-cotton-candy'
  | 'joy-candy-land'
  | 'joy-balloon-burst'
  | 'joy-gummy-jelly'
  | 'joy-cotton-cloud-sky'
  | 'joy-lollipop-carnival'
  | 'minimal-cobalt-3d'
  | 'minimal-crimson-foil'
  | 'minimal-kinetic-crimson'
  | 'minimal-silk-ribbon'
  | 'minimal-paint-splash'
  | 'minimal-gold-obsidian'
  | 'minimal-cobalt-pop'
  | 'minimal-cloud-3d'
  | 'approved-original'
  | 'campaign-50'
  | 'number-3'
  | 'shopping-day'
  | 'the-gift'
  | 'product-collection'
  | 'product-hero'
  | 'flat-lay'
  | 'winter-campaign'
  | 'sibling-campaign'
  | 'artistic-product';

export interface ProductAsset {
  id: string;
  label: string;
  shortLabel: string;
  sourceFile: string;
  url: string;
  kind: 'original' | 'studio' | 'custom';
  /** Optional normalized source crop box (0..1) to cleanly frame the garment without background artifacts */
  crop?: { x: number; y: number; w: number; h: number };
}

export interface PosterTextConfig {
  headline: string;
  countdown: string;
  discount: string;
  subtitle: string;
  footer: string;
  showHeadline: boolean;
  showCountdown: boolean;
  showDiscount: boolean;
  showSubtitle: boolean;
  showFooter: boolean;
  showAllText: boolean;
  typographyPreset: TypographyPreset;
  textColor: string;
  accentColor: string;
  align: TextAlignment;
  /** Normalized 0..100 anchor position for the primary headline/discount block */
  offsetX: number;
  offsetY: number;
  /** Relative font size multipliers (0.6..1.6) */
  headlineScale: number;
  discountScale: number;
  subtitleScale: number;
  letterSpacing: number;
}

export interface PosterLogoConfig {
  dataUrl: string | null;
  fileName: string | null;
  position: LogoPosition;
  scale: number; // 0.4..1.8
  opacity: number; // 0.2..1
}

export interface PosterConfig {
  id: string;
  index: number;
  code: string;
  name: string;
  category: string;
  artDirection: string;
  layoutId: PosterLayoutId;
  defaultArtworkUrl: string;
  /** 'campaign' uses the poster's bespoke editorial artwork, or a ProductAsset.id */
  selectedProductId: string;
  backgroundColor: string;
  backgroundTreatment: BackgroundTreatment;
  frameWidth: number; // px at 1080 base width (0..96)
  imageScale: number; // 0.8..1.35
  imageOffsetY: number; // -20..20 (% of height)
  showCollectionCaptions: boolean;
  text: PosterTextConfig;
  logo: PosterLogoConfig;
}

export interface ExportOptions {
  scale: 1 | 2; // 1 = 1080x1350, 2 = 2160x2700
  includeGuides?: boolean;
}
