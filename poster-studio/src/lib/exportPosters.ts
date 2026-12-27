import JSZip from 'jszip';
import type { ExportOptions, PosterConfig, ProductAsset } from '../types/poster';
import { POSTER_BASE_HEIGHT, POSTER_BASE_WIDTH, renderPosterToCanvas } from './posterRenderer';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getPosterFileName(poster: PosterConfig, scale: 1 | 2): string {
  const w = POSTER_BASE_WIDTH * scale;
  const h = POSTER_BASE_HEIGHT * scale;
  const hasNonAscii = /[^\x20-\x7E]/.test(poster.name);
  const slug = hasNonAscii ? poster.layoutId : slugify(poster.name) || poster.layoutId;
  return `UNANA-Poster-${poster.code}-${slug}-${w}x${h}.png`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function renderPosterToPngBlob(
  poster: PosterConfig,
  customProducts: ProductAsset[],
  options: ExportOptions
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  await renderPosterToCanvas(canvas, poster, customProducts, {
    scale: options.scale,
    includeGuides: false,
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Failed to export PNG for ${poster.name}`));
      },
      'image/png',
      1.0
    );
  });
}

export async function exportSinglePosterPng(
  poster: PosterConfig,
  customProducts: ProductAsset[],
  scale: 1 | 2 = 1
): Promise<void> {
  const blob = await renderPosterToPngBlob(poster, customProducts, { scale });
  triggerBlobDownload(blob, getPosterFileName(poster, scale));
}

export async function exportAllPostersZip(
  posters: PosterConfig[],
  customProducts: ProductAsset[],
  scale: 1 | 2 = 1,
  onProgress?: (current: number, total: number, posterName: string) => void
): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder('UNANA-Kidswear-Sale-Campaign');
  const total = posters.length;

  for (let i = 0; i < total; i++) {
    const poster = posters[i];
    onProgress?.(i + 1, total, poster.name);
    const blob = await renderPosterToPngBlob(poster, customProducts, { scale });
    const filename = getPosterFileName(poster, scale);
    folder?.file(filename, blob);
  }

  const w = POSTER_BASE_WIDTH * scale;
  const h = POSTER_BASE_HEIGHT * scale;
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(zipBlob, `UNANA-Kidswear-${total}-Posters-${w}x${h}.zip`);
}
