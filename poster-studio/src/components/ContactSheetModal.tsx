import { motion, AnimatePresence } from 'framer-motion';
import { Download, FolderDown, X } from 'lucide-react';
import type { PosterConfig, ProductAsset } from '../types/poster';
import { PosterCanvas } from './PosterCanvas';

interface ContactSheetModalProps {
  open: boolean;
  posters: PosterConfig[];
  activeId: string;
  customProducts: ProductAsset[];
  exportScale: 1 | 2;
  isExportingAll: boolean;
  onClose: () => void;
  onSelectPoster: (id: string) => void;
  onDownloadSingle: (poster: PosterConfig) => void;
  onDownloadAll: () => void;
}

export function ContactSheetModal({
  open,
  posters,
  activeId,
  customProducts,
  exportScale,
  isExportingAll,
  onClose,
  onSelectPoster,
  onDownloadSingle,
  onDownloadAll,
}: ContactSheetModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col bg-[#0e0d0c]/95 backdrop-blur-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.26em] text-[#E8BB4F] uppercase">
                UNANA Kidswear · Campaign Contact Sheet
              </p>
              <h2 className="font-editorial text-xl font-semibold text-[#F7F1E8]">
                All 10 Advertising Posters ({1080 * exportScale} × {1350 * exportScale} px)
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isExportingAll}
                onClick={onDownloadAll}
                className="flex items-center gap-2 rounded-lg bg-[#B82032] px-4 py-2 text-xs font-semibold text-[#F7F1E8] transition-colors hover:bg-[#cf263b] disabled:opacity-50"
              >
                <FolderDown className="h-4 w-4" />
                Download All 10 (ZIP)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#F7F1E8] hover:bg-white/10"
                aria-label="Close campaign contact sheet"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="studio-scroll flex-1 overflow-y-auto p-6">
            <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {posters.map((poster) => {
                const isActive = poster.id === activeId;
                return (
                  <div
                    key={poster.id}
                    className={`group flex flex-col overflow-hidden rounded-xl border bg-[#171614] transition-all ${
                      isActive
                        ? 'border-[#B82032] ring-1 ring-[#B82032]'
                        : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPoster(poster.id);
                        onClose();
                      }}
                      className="relative w-full text-left"
                    >
                      <PosterCanvas
                        poster={poster}
                        customProducts={customProducts}
                        renderScale={0.45}
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/35 group-hover:opacity-100">
                        <span className="rounded-full bg-[#F7F1E8] px-3.5 py-1.5 text-xs font-semibold text-[#141311]">
                          Open in Editor
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-2 p-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] text-[#E8BB4F]">
                          POSTER {poster.code}
                        </p>
                        <p className="truncate text-xs font-medium text-[#F7F1E8]">
                          {poster.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDownloadSingle(poster)}
                        title={`Download Poster ${poster.code} PNG`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#F7F1E8]/80 hover:border-white/30 hover:bg-white/10 hover:text-[#F7F1E8]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
