import type { ProductAsset } from '../types/poster';

export const BRAND_PALETTE = [
  { name: 'Crimson Red', hex: '#B82032', dark: true },
  { name: 'Warm Cream', hex: '#F7F1E8', dark: false },
  { name: 'Soft Blush', hex: '#F2DCE0', dark: false },
  { name: 'Cobalt Blue', hex: '#244B9B', dark: true },
  { name: 'Warm Yellow', hex: '#E8BB4F', dark: false },
] as const;

export const TEXT_COLOR_SWATCHES = [
  { name: 'Warm Cream', hex: '#F7F1E8' },
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Editorial Ink', hex: '#1C1917' },
  { name: 'Deep Burgundy', hex: '#6B1220' },
  { name: 'Crimson Red', hex: '#B82032' },
  { name: 'Cobalt Blue', hex: '#244B9B' },
  { name: 'Warm Yellow', hex: '#E8BB4F' },
  { name: 'Soft Blush', hex: '#F2DCE0' },
] as const;

export const PRODUCT_CATALOG: ProductAsset[] = [
  {
    id: 'orig-0794',
    label: 'Original IMG_0794 — Hello Kitty Sweatshirts Trio',
    shortLabel: 'IMG_0794 Trio',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/products/IMG_0794.jpeg',
    kind: 'original',
  },
  {
    id: 'orig-0792',
    label: 'Original IMG_0792 — Burgundy Winter Jacket',
    shortLabel: 'IMG_0792 Jacket',
    sourceFile: 'IMG_0792.jpeg',
    url: '/assets/products/IMG_0792.jpeg',
    kind: 'original',
    // Cleanly excludes the top-left corner wall text while preserving the full child & jacket
    crop: { x: 0.0, y: 0.16, w: 1.0, h: 0.84 },
  },
  {
    id: 'studio-pink',
    label: 'Hello Kitty Sweatshirt — Soft Pink',
    shortLabel: 'Pink Sweatshirt',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/products/product-pink-studio.jpg',
    kind: 'studio',
  },
  {
    id: 'studio-cream',
    label: 'Hello Kitty Sweatshirt — Warm Cream',
    shortLabel: 'Cream Sweatshirt',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/posters/poster-07.jpg',
    kind: 'studio',
  },
  {
    id: 'studio-lavender',
    label: 'Hello Kitty Sweatshirt — Pale Lavender',
    shortLabel: 'Lavender Sweatshirt',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/products/product-lavender-studio.jpg',
    kind: 'studio',
  },
  {
    id: 'studio-burgundy',
    label: 'Burgundy Hooded Winter Puffer Jacket',
    shortLabel: 'Burgundy Jacket',
    sourceFile: 'IMG_0792.jpeg',
    url: '/assets/products/product-burgundy-studio.jpg',
    kind: 'studio',
  },
];

export interface CollectionPanelSpec {
  id: string;
  code: string;
  caption: string;
  url: string;
  crop?: { x: number; y: number; w: number; h: number };
}

/**
 * Six authentic catalogue panels strictly derived from IMG_0794.jpeg & IMG_0792.jpeg.
 * Never fabricates additional garment variations.
 */
export const COLLECTION_PANELS: CollectionPanelSpec[] = [
  {
    id: 'panel-pink',
    code: '01',
    caption: 'RIBBON FLEECE · PINK',
    url: '/assets/products/product-pink-studio.jpg',
    crop: { x: 0.03, y: 0.14, w: 0.94, h: 0.72 },
  },
  {
    id: 'panel-cream',
    code: '02',
    caption: 'RIBBON FLEECE · CREAM',
    url: '/assets/posters/poster-07.jpg',
    crop: { x: 0.02, y: 0.16, w: 0.96, h: 0.68 },
  },
  {
    id: 'panel-lavender',
    code: '03',
    caption: 'RIBBON FLEECE · LAVENDER',
    url: '/assets/products/product-lavender-studio.jpg',
    crop: { x: 0.02, y: 0.04, w: 0.96, h: 0.92 },
  },
  {
    id: 'panel-burgundy',
    code: '04',
    caption: 'WINTER PUFFER · BURGUNDY',
    url: '/assets/products/product-burgundy-studio.jpg',
    crop: { x: 0.02, y: 0.04, w: 0.96, h: 0.92 },
  },
  {
    id: 'panel-trio-orig',
    code: '05',
    caption: 'ORIGINAL TRIO · IMG_0794',
    url: '/assets/products/IMG_0794.jpeg',
    crop: { x: 0.06, y: 0.06, w: 0.88, h: 0.88 },
  },
  {
    id: 'panel-jacket-detail',
    code: '06',
    caption: 'TAILORING DETAIL · IMG_0792',
    url: '/assets/products/IMG_0792.jpeg',
    crop: { x: 0.04, y: 0.28, w: 0.9, h: 0.56 },
  },
];
