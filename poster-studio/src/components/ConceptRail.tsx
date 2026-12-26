import { motion } from 'framer-motion';
import type { PosterConfig, ProductAsset } from '../types/poster';
import { PosterCanvas } from './PosterCanvas';

interface ConceptRailProps {
  posters: PosterConfig[];
  activeId: string;
  customProducts: ProductAsset[];
  onSelect: (id: string) => void;
}

export function ConceptRail({
  posters,
  activeId,
  customProducts,
  onSelect,
}: ConceptRailProps) {
  return (
    <aside className="flex flex-col border-b border-white/10 bg-[#141311] lg:w-[272px] lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.22em] text-[#F7F1E8]/45 uppercase">
            Campaign Series
          </p>
          <p className="text-xs font-medium text-[#F7F1E8]/90">
            10 Editorial Concepts
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium tracking-wider text-[#E8BB4F]">
          4:5 IG
        </span>
      </div>

      <div className="studio-scroll flex gap-2.5 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">
        {posters.map((poster) => {
          const isActive = poster.id === activeId;
          return (
            <button
              key={poster.id}
              type="button"
              onClick={() => onSelect(poster.id)}
              className={`group relative flex w-[142px] shrink-0 flex-col gap-2 rounded-xl border p-2 text-left transition-all lg:w-full lg:flex-row lg:items-center lg:gap-3 ${
                isActive
                  ? 'border-[#B82032]/80 bg-[#B82032]/12 shadow-[0_0_0_1px_rgba(184,32,50,0.35)]'
                  : 'border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="active-concept-bar"
                  className="hidden lg:block absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r-full bg-[#B82032]"
                />
              )}

              <div className="w-full overflow-hidden rounded-lg border border-white/10 bg-[#1a1917] shadow-sm lg:w-[54px] lg:shrink-0">
                <PosterCanvas
                  poster={poster}
                  customProducts={customProducts}
                  renderScale={0.22}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      isActive ? 'text-[#E8BB4F]' : 'text-[#F7F1E8]/45'
                    }`}
                  >
                    {poster.code}
                  </span>
                  <span
                    className="h-2 w-2 rounded-full border border-white/25"
                    style={{ backgroundColor: poster.backgroundColor }}
                  />
                </div>
                <p
                  className={`truncate text-xs font-medium ${
                    isActive ? 'text-[#F7F1E8]' : 'text-[#F7F1E8]/80 group-hover:text-[#F7F1E8]'
                  }`}
                >
                  {poster.name}
                </p>
                <p className="truncate text-[10px] text-[#F7F1E8]/45">
                  {poster.category}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
