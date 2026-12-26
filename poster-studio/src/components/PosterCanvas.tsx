import { useEffect, useRef, useState } from 'react';
import {
  POSTER_BASE_HEIGHT,
  POSTER_BASE_WIDTH,
  renderPosterToCanvas,
} from '../lib/posterRenderer';
import type { PosterConfig, ProductAsset } from '../types/poster';

interface PosterCanvasProps {
  poster: PosterConfig;
  customProducts: ProductAsset[];
  /** Canvas resolution multiplier relative to 1080x1350 (e.g., 0.25 for thumbnails, 1 for stage) */
  renderScale?: number;
  includeGuides?: boolean;
  className?: string;
}

export function PosterCanvas({
  poster,
  customProducts,
  renderScale = 1,
  includeGuides = false,
  className = '',
}: PosterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    renderPosterToCanvas(canvas, poster, customProducts, {
      scale: renderScale as 1 | 2,
      includeGuides,
    })
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [poster, customProducts, renderScale, includeGuides]);

  return (
    <div
      className={`relative aspect-[4/5] overflow-hidden bg-[#1e1c1a] ${className}`}
    >
      <canvas
        ref={canvasRef}
        width={Math.round(POSTER_BASE_WIDTH * renderScale)}
        height={Math.round(POSTER_BASE_HEIGHT * renderScale)}
        className={`h-full w-full block object-contain transition-opacity duration-200 ${
          ready ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1c1a18]">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#F7F1E8]/20 border-t-[#B82032]" />
        </div>
      )}
    </div>
  );
}
