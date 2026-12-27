import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderDown,
  Grid2x2,
  Grid3x3,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { ConceptRail } from './components/ConceptRail';
import { ContactSheetModal } from './components/ContactSheetModal';
import { InspectorPanel } from './components/InspectorPanel';
import { PosterCanvas } from './components/PosterCanvas';
import { createDefaultPosters } from './data/posters';
import { BRAND_LOGO_URL, COLLECTION_PANELS, PRODUCT_CATALOG } from './data/products';
import { exportAllPostersZip, exportSinglePosterPng } from './lib/exportPosters';
import { preloadImages } from './lib/imageCache';
import { POSTER_BASE_HEIGHT, POSTER_BASE_WIDTH } from './lib/posterRenderer';
import type { PosterConfig, ProductAsset } from './types/poster';

const STORAGE_KEY = 'unana-poster-studio-mn-8-countdown-bold-v3';

function loadSavedPosters(): PosterConfig[] {
  const defaults = createDefaultPosters();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as PosterConfig[];
    if (!Array.isArray(parsed) || parsed.length !== defaults.length) return defaults;
    return defaults.map((def, idx) => ({
      ...def,
      ...parsed[idx],
      text: { ...def.text, ...(parsed[idx]?.text ?? {}) },
      logo: { ...def.logo, ...(parsed[idx]?.logo ?? {}) },
    }));
  } catch {
    return defaults;
  }
}

export function App() {
  const [posters, setPosters] = useState<PosterConfig[]>(loadSavedPosters);
  const [activeId, setActiveId] = useState<string>('poster-01');
  const [customProducts, setCustomProducts] = useState<ProductAsset[]>([]);
  const [showGuides, setShowGuides] = useState<boolean>(false);
  const [expandedStage, setExpandedStage] = useState<boolean>(false);
  const [contactSheetOpen, setContactSheetOpen] = useState<boolean>(false);
  const [exportScale, setExportScale] = useState<1 | 2>(1);
  const [exportingSingle, setExportingSingle] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{
    current: number;
    total: number;
    name: string;
  } | null>(null);

  const activeIndex = useMemo(
    () => Math.max(0, posters.findIndex((p) => p.id === activeId)),
    [posters, activeId]
  );
  const activePoster = posters[activeIndex] ?? posters[0];

  // Preload all campaign photography, real UNANA logo & original product shots on mount
  useEffect(() => {
    const urls = [
      BRAND_LOGO_URL,
      ...posters.map((p) => p.defaultArtworkUrl),
      ...PRODUCT_CATALOG.map((p) => p.url),
      ...COLLECTION_PANELS.map((p) => p.url),
    ];
    void preloadImages(urls);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist edits locally (skip if data URLs exceed storage quota)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posters));
    } catch {
      // Ignore quota exceeded for large embedded logos
    }
  }, [posters]);

  const goToPrev = useCallback(() => {
    const nextIdx = (activeIndex - 1 + posters.length) % posters.length;
    setActiveId(posters[nextIdx].id);
  }, [activeIndex, posters]);

  const goToNext = useCallback(() => {
    const nextIdx = (activeIndex + 1) % posters.length;
    setActiveId(posters[nextIdx].id);
  }, [activeIndex, posters]);

  // Keyboard navigation when not typing inside an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') goToPrev();
      else if (e.key === 'ArrowRight') goToNext();
      else if (e.key === 'Escape' && contactSheetOpen) setContactSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToPrev, goToNext, contactSheetOpen]);

  const updateActivePoster = useCallback(
    (updater: (prev: PosterConfig) => PosterConfig) => {
      setPosters((prev) =>
        prev.map((p) => (p.id === activeId ? updater(p) : p))
      );
    },
    [activeId]
  );

  const syncCopyToAll = useCallback(() => {
    const { headline, discount, subtitle, footer } = activePoster.text;
    setPosters((prev) =>
      prev.map((p) => ({
        ...p,
        text: { ...p.text, headline, discount, subtitle, footer },
      }))
    );
  }, [activePoster.text]);

  const syncLogoToAll = useCallback(() => {
    const logoCopy = { ...activePoster.logo };
    setPosters((prev) =>
      prev.map((p) =>
        p.layoutId === 'approved-original' ? p : { ...p, logo: { ...logoCopy } }
      )
    );
  }, [activePoster.logo]);

  const resetActivePoster = useCallback(() => {
    const defaults = createDefaultPosters();
    const match = defaults.find((d) => d.id === activeId);
    if (!match) return;
    setPosters((prev) => prev.map((p) => (p.id === activeId ? match : p)));
  }, [activeId]);

  const handleDownloadSingle = useCallback(
    async (poster: PosterConfig) => {
      setExportingSingle(true);
      try {
        await exportSinglePosterPng(poster, customProducts, exportScale);
      } finally {
        setExportingSingle(false);
      }
    },
    [customProducts, exportScale]
  );

  const handleDownloadAll = useCallback(async () => {
    setBatchProgress({ current: 0, total: posters.length, name: posters[0].name });
    try {
      await exportAllPostersZip(
        posters,
        customProducts,
        exportScale,
        (current, total, name) => setBatchProgress({ current, total, name })
      );
    } finally {
      setTimeout(() => setBatchProgress(null), 600);
    }
  }, [posters, customProducts, exportScale]);

  const exportWidth = POSTER_BASE_WIDTH * exportScale;
  const exportHeight = POSTER_BASE_HEIGHT * exportScale;

  return (
    <div className="flex min-h-screen flex-col bg-[#11100f] text-[#F7F1E8] lg:h-screen lg:overflow-hidden">
      {/* Top Creative Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#141311] px-4 py-2.5 lg:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B82032] font-editorial text-lg font-bold text-[#F7F1E8] shadow-sm">
            U
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-editorial text-base font-semibold tracking-wide text-[#F7F1E8]">
                UNANA KIDSWEAR
              </h1>
              <span className="hidden rounded border border-white/12 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium tracking-[0.18em] text-[#E8BB4F] uppercase sm:inline-block">
                Campaign Studio
              </span>
            </div>
            <p className="text-[11px] text-[#F7F1E8]/50">
              Sale Advertising Suite · 4:5 Editorial Poster Engine
            </p>
          </div>
        </div>

        {/* Center Prev / Next Concept Switcher */}
        <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-1">
          <button
            type="button"
            onClick={goToPrev}
            aria-label="Previous poster concept"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#F7F1E8]/75 transition-colors hover:bg-white/10 hover:text-[#F7F1E8]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="px-2 text-center">
            <span className="font-mono text-xs font-semibold text-[#E8BB4F]">
              {activePoster.code}
            </span>
            <span className="mx-1.5 text-xs text-[#F7F1E8]/30">/</span>
            <span className="font-mono text-xs text-[#F7F1E8]/55">08</span>
            <span className="ml-2 hidden text-xs font-medium text-[#F7F1E8]/90 md:inline">
              {activePoster.name}
            </span>
          </div>
          <button
            type="button"
            onClick={goToNext}
            aria-label="Next poster concept"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#F7F1E8]/75 transition-colors hover:bg-white/10 hover:text-[#F7F1E8]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Right Export & Overview Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Contact Sheet Wall Button */}
          <button
            type="button"
            onClick={() => setContactSheetOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#F7F1E8]/85 transition-colors hover:border-white/25 hover:bg-white/[0.09]"
          >
            <Grid2x2 className="h-3.5 w-3.5 text-[#E8BB4F]" />
            <span className="hidden sm:inline">All 8 View</span>
          </button>

          {/* Export Resolution Toggle */}
          <div className="flex items-center rounded-lg border border-white/12 bg-white/[0.03] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setExportScale(1)}
              className={`rounded-md px-2 py-1 font-mono transition-colors ${
                exportScale === 1
                  ? 'bg-[#F7F1E8] font-semibold text-[#141311]'
                  : 'text-[#F7F1E8]/60 hover:text-[#F7F1E8]'
              }`}
              title="Instagram Feed Standard 1080 × 1350 px"
            >
              1×
            </button>
            <button
              type="button"
              onClick={() => setExportScale(2)}
              className={`rounded-md px-2 py-1 font-mono transition-colors ${
                exportScale === 2
                  ? 'bg-[#F7F1E8] font-semibold text-[#141311]'
                  : 'text-[#F7F1E8]/60 hover:text-[#F7F1E8]'
              }`}
              title="Ultra-HD Retina 2160 × 2700 px"
            >
              2×
            </button>
          </div>

          {/* Download Current PNG */}
          <button
            type="button"
            disabled={exportingSingle}
            onClick={() => handleDownloadSingle(activePoster)}
            className="flex items-center gap-1.5 rounded-lg border border-[#F7F1E8]/25 bg-[#F7F1E8] px-3 py-1.5 text-xs font-semibold text-[#141311] transition-colors hover:bg-white disabled:opacity-60"
          >
            {exportingSingle ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>Download PNG</span>
          </button>

          {/* Download All 10 Posters */}
          <button
            type="button"
            disabled={Boolean(batchProgress)}
            onClick={handleDownloadAll}
            className="flex items-center gap-1.5 rounded-lg bg-[#B82032] px-3.5 py-1.5 text-xs font-semibold text-[#F7F1E8] shadow-sm transition-colors hover:bg-[#cf253a] disabled:opacity-60"
          >
            {batchProgress ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FolderDown className="h-3.5 w-3.5" />
            )}
            <span>
              {batchProgress
                ? `Exporting ${batchProgress.current}/${batchProgress.total}`
                : 'Download All 8'}
            </span>
          </button>
        </div>
      </header>

      {/* Main 3-Pane Studio Workspace */}
      <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        {/* Left: 10 Poster Concept Cards */}
        <ConceptRail
          posters={posters}
          activeId={activePoster.id}
          customProducts={customProducts}
          onSelect={setActiveId}
        />

        {/* Center: Live Poster Stage */}
        <main className="studio-stage-bg relative flex flex-1 flex-col items-center justify-between overflow-y-auto px-4 py-4 lg:min-h-0 lg:overflow-hidden lg:px-8 lg:py-5">
          {/* Top Stage Info Bar */}
          <div className="flex w-full max-w-[680px] flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#E8BB4F]">
                  POSTER {activePoster.code}
                </span>
                <span className="text-xs text-white/25">·</span>
                <span className="truncate text-xs font-medium text-[#F7F1E8]">
                  {activePoster.name}
                </span>
              </div>
              <p className="truncate text-[11px] text-[#F7F1E8]/50">
                {activePoster.artDirection}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  showGuides
                    ? 'border-[#E8BB4F] bg-[#E8BB4F]/15 text-[#E8BB4F]'
                    : 'border-white/10 bg-black/25 text-[#F7F1E8]/65 hover:border-white/25 hover:text-[#F7F1E8]'
                }`}
                title="Toggle Instagram safe-margin & rule-of-thirds guides (never exported)"
              >
                <Grid3x3 className="h-3.5 w-3.5" />
                <span>Guides</span>
              </button>

              <button
                type="button"
                onClick={() => setExpandedStage((v) => !v)}
                className="hidden items-center gap-1 rounded-lg border border-white/10 bg-black/25 px-2.5 py-1 text-[11px] font-medium text-[#F7F1E8]/65 transition-colors hover:border-white/25 hover:text-[#F7F1E8] lg:flex"
                title="Toggle stage zoom"
              >
                {expandedStage ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
                <span>{expandedStage ? 'Fit' : 'Focus'}</span>
              </button>
            </div>
          </div>

          {/* Center Poster Canvas with Prev / Next Flanking Arrows */}
          <div className="relative my-3 flex w-full flex-1 items-center justify-center lg:min-h-0">
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous poster"
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/40 text-[#F7F1E8]/80 backdrop-blur-sm transition-all hover:scale-105 hover:border-white/30 hover:bg-black/70 hover:text-white xl:flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex flex-1 items-center justify-center px-2 lg:h-full lg:min-h-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePoster.id}
                  initial={{ opacity: 0, y: 8, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.985 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className={`relative aspect-[4/5] w-full overflow-hidden rounded-sm border border-white/15 shadow-[0_28px_80px_rgba(0,0,0,0.65)] ${
                    expandedStage
                      ? 'max-w-[540px] lg:h-[calc(100vh-170px)] lg:w-auto lg:max-w-full'
                      : 'max-w-[440px] lg:h-[calc(100vh-215px)] lg:max-h-[680px] lg:w-auto lg:max-w-full'
                  }`}
                >
                  <PosterCanvas
                    poster={activePoster}
                    customProducts={customProducts}
                    renderScale={1}
                    includeGuides={showGuides}
                    className="h-full w-full"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next poster"
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/40 text-[#F7F1E8]/80 backdrop-blur-sm transition-all hover:scale-105 hover:border-white/30 hover:bg-black/70 hover:text-white xl:flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Bottom Stage Metadata Strip */}
          <div className="flex w-full max-w-[680px] flex-wrap items-center justify-between gap-2 text-[11px] text-[#F7F1E8]/50">
            <div className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-[#B82032]" />
              <span>
                Export: <strong className="font-mono text-[#F7F1E8]/85">{exportWidth} × {exportHeight} px</strong> PNG (4:5 Instagram Feed)
              </span>
            </div>
            <span className="hidden sm:inline">
              Use <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">←</kbd>{' '}
              <kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">→</kbd>{' '}
              keys to step through campaign
            </span>
          </div>
        </main>

        {/* Right: Art Direction & Typography Inspector */}
        <InspectorPanel
          poster={activePoster}
          customProducts={customProducts}
          onChange={updateActivePoster}
          onSyncCopyToAll={syncCopyToAll}
          onSyncLogoToAll={syncLogoToAll}
          onResetPoster={resetActivePoster}
          onAddCustomProduct={(asset) =>
            setCustomProducts((prev) => [...prev, asset])
          }
        />
      </div>

      {/* Batch Export Progress Toast */}
      <AnimatePresence>
        {batchProgress && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed right-5 bottom-5 z-50 w-80 rounded-xl border border-white/15 bg-[#1b1917]/95 p-4 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center justify-between text-xs font-medium text-[#F7F1E8]">
              <span>Rendering Campaign Pack</span>
              <span className="font-mono text-[#E8BB4F]">
                {batchProgress.current} / {batchProgress.total}
              </span>
            </div>
            <p className="mt-1 truncate text-[11px] text-[#F7F1E8]/55">
              {batchProgress.name} ({exportWidth} × {exportHeight} px)
            </p>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#B82032] transition-all duration-200"
                style={{
                  width: `${Math.round(
                    (batchProgress.current / Math.max(1, batchProgress.total)) * 100
                  )}%`,
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Campaign Contact Sheet Modal */}
      <ContactSheetModal
        open={contactSheetOpen}
        posters={posters}
        activeId={activePoster.id}
        customProducts={customProducts}
        exportScale={exportScale}
        isExportingAll={Boolean(batchProgress)}
        onClose={() => setContactSheetOpen(false)}
        onSelectPoster={setActiveId}
        onDownloadSingle={handleDownloadSingle}
        onDownloadAll={handleDownloadAll}
      />
    </div>
  );
}

export default App;
