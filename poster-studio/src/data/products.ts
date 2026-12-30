import type { ProductAsset } from '../types/poster';

export const BRAND_LOGO_URL = '/assets/unana-logo.png';

export const BRAND_PALETTE = [
  { name: 'Анар улаан', hex: '#B82032', dark: true },
  { name: 'Дулаан цөцгий', hex: '#F7F1E8', dark: false },
  { name: 'Зөөлөн ягаан', hex: '#F2DCE0', dark: false },
  { name: 'Кобальт цэнхэр', hex: '#244B9B', dark: true },
  { name: 'Дулаан шар', hex: '#E8BB4F', dark: false },
] as const;

export const TEXT_COLOR_SWATCHES = [
  { name: 'Дулаан цөцгий', hex: '#F7F1E8' },
  { name: 'Цэвэр цагаан', hex: '#FFFFFF' },
  { name: 'Гүн хар', hex: '#1C1917' },
  { name: 'Гүн хүрэн', hex: '#6B1220' },
  { name: 'Анар улаан', hex: '#B82032' },
  { name: 'Кобальт цэнхэр', hex: '#244B9B' },
  { name: 'Дулаан шар', hex: '#E8BB4F' },
  { name: 'Зөөлөн ягаан', hex: '#F2DCE0' },
] as const;

export const PRODUCT_CATALOG: ProductAsset[] = [
  {
    id: 'orig-0794',
    label: 'Эх зураг IMG_0794 — Hello Kitty гурван цамц',
    shortLabel: 'IMG_0794 Цамцнууд',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/products/IMG_0794.jpeg',
    kind: 'original',
  },
  {
    id: 'orig-0792',
    label: 'Эх зураг IMG_0792 — Хүрэн өвлийн куртк',
    shortLabel: 'IMG_0792 Куртк',
    sourceFile: 'IMG_0792.jpeg',
    url: '/assets/products/IMG_0792.jpeg',
    kind: 'original',
    crop: { x: 0.0, y: 0.16, w: 1.0, h: 0.84 },
  },
  {
    id: 'studio-pink',
    label: 'Hello Kitty цамц — Зөөлөн ягаан',
    shortLabel: 'Ягаан цамц',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/products/product-pink-studio.jpg',
    kind: 'studio',
  },
  {
    id: 'studio-cream',
    label: 'Hello Kitty цамц — Цөцгийн цагаан',
    shortLabel: 'Цагаан цамц',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/posters/poster-07.jpg',
    kind: 'studio',
  },
  {
    id: 'studio-lavender',
    label: 'Hello Kitty цамц — Нил ягаан',
    shortLabel: 'Нил ягаан цамц',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/products/product-lavender-studio.jpg',
    kind: 'studio',
  },
  {
    id: 'studio-burgundy',
    label: 'Хүрэн өвлийн малгайтай куртк',
    shortLabel: 'Хүрэн куртк',
    sourceFile: 'IMG_0792.jpeg',
    url: '/assets/products/product-burgundy-studio.jpg',
    kind: 'studio',
  },
  {
    id: 'studio-artistic',
    label: 'Уран зургийн дэвсгэртэй ягаан цамц',
    shortLabel: 'Урлагийн загвар',
    sourceFile: 'IMG_0794.jpeg',
    url: '/assets/posters/poster-10.jpg',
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
    caption: 'ЯГААН ЦАМЦ',
    url: '/assets/products/product-pink-studio.jpg',
    crop: { x: 0.03, y: 0.14, w: 0.94, h: 0.72 },
  },
  {
    id: 'panel-cream',
    code: '02',
    caption: 'ЦӨЦГИЙН ЦАГААН',
    url: '/assets/posters/poster-07.jpg',
    crop: { x: 0.02, y: 0.16, w: 0.96, h: 0.68 },
  },
  {
    id: 'panel-lavender',
    code: '03',
    caption: 'НИЛ ЯГААН ЦАМЦ',
    url: '/assets/products/product-lavender-studio.jpg',
    crop: { x: 0.02, y: 0.04, w: 0.96, h: 0.92 },
  },
  {
    id: 'panel-burgundy',
    code: '04',
    caption: 'ХҮРЭН КУРТК',
    url: '/assets/products/product-burgundy-studio.jpg',
    crop: { x: 0.02, y: 0.04, w: 0.96, h: 0.92 },
  },
  {
    id: 'panel-trio-orig',
    code: '05',
    caption: 'ГУРВАН ӨНГӨ',
    url: '/assets/products/IMG_0794.jpeg',
    crop: { x: 0.06, y: 0.06, w: 0.88, h: 0.88 },
  },
  {
    id: 'panel-jacket-detail',
    code: '06',
    caption: 'ОЁДЛЫН НАРИЙВЧЛАЛ',
    url: '/assets/products/IMG_0792.jpeg',
    crop: { x: 0.04, y: 0.28, w: 0.9, h: 0.56 },
  },
];
