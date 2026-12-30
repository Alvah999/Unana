import { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  BRAND_LOGO_URL,
  BRAND_PALETTE,
  PRODUCT_CATALOG,
  TEXT_COLOR_SWATCHES,
} from '../data/products';
import { isLightColor } from '../lib/posterRenderer';
import type {
  BackgroundTreatment,
  LogoPosition,
  PosterConfig,
  ProductAsset,
  TextAlignment,
  TypographyPreset,
} from '../types/poster';

type InspectorTab = 'copy' | 'layout' | 'media';

interface InspectorPanelProps {
  poster: PosterConfig;
  customProducts: ProductAsset[];
  onChange: (updater: (prev: PosterConfig) => PosterConfig) => void;
  onSyncCopyToAll: () => void;
  onSyncLogoToAll: () => void;
  onResetPoster: () => void;
  onAddCustomProduct: (asset: ProductAsset) => void;
}

const COUNTDOWN_PRESETS = [
  'ХЯМДРАЛ ЭХЭЛЛЭЭ',
  '5 ХОНОГ ҮЛДЛЭЭ',
  '4 ХОНОГ ҮЛДЛЭЭ',
  '3 ХОНОГ ҮЛДЛЭЭ',
  '2 ХОНОГ ҮЛДЛЭЭ',
  '1 ХОНОГ ҮЛДЛЭЭ',
  'СҮҮЛИЙН ӨДӨР',
];

const DISCOUNT_PRESETS = [
  '50% ХҮРТЭЛ ХЯМДРАЛ',
  'ИХ ХЯМДРАЛ 50%',
  '40% ХҮРТЭЛ ХЯМДРАЛ',
  'ӨВЛИЙН ХЯМДРАЛ',
];

const TYPOGRAPHY_PRESETS: Array<{
  id: TypographyPreset;
  label: string;
  desc: string;
}> = [
  { id: 'couture', label: 'Couture Serif', desc: 'Playfair + Garamond' },
  { id: 'editorial', label: 'Modern Editorial', desc: 'Playfair + Manrope' },
  { id: 'campaign', label: 'Bold Campaign', desc: 'Montserrat Display' },
];

const BACKGROUND_TREATMENTS: Array<{
  id: BackgroundTreatment;
  label: string;
}> = [
  { id: 'natural', label: 'Full Bleed' },
  { id: 'framed', label: 'Editorial Mat' },
  { id: 'wash', label: 'Color Wash' },
  { id: 'solid', label: 'Solid Studio' },
];

const LOGO_POSITIONS: Array<{ id: LogoPosition; label: string }> = [
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-center', label: 'Top Center' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'bottom-center', label: 'Bottom' },
];

const TEXT_ANCHOR_PRESETS: Array<{
  label: string;
  align: TextAlignment;
  offsetX: number;
  offsetY: number;
}> = [
  { label: 'Top Center', align: 'center', offsetX: 50, offsetY: 8 },
  { label: 'Top Left', align: 'left', offsetX: 8, offsetY: 9 },
  { label: 'Right Column', align: 'left', offsetX: 60, offsetY: 32 },
  { label: 'Lower Center', align: 'center', offsetX: 50, offsetY: 66 },
];

export function InspectorPanel({
  poster,
  customProducts,
  onChange,
  onSyncCopyToAll,
  onSyncLogoToAll,
  onResetPoster,
  onAddCustomProduct,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<InspectorTab>('copy');
  const [copiedBanner, setCopiedBanner] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const productInputRef = useRef<HTMLInputElement | null>(null);

  const flashNotice = (msg: string) => {
    setCopiedBanner(msg);
    setTimeout(() => setCopiedBanner(null), 2200);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      onChange((prev) => ({
        ...prev,
        logo: { ...prev.logo, dataUrl, fileName: file.name },
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCustomProductUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      const newAsset: ProductAsset = {
        id: `custom-${Date.now()}`,
        label: file.name.replace(/\.[^.]+$/, ''),
        shortLabel: file.name.replace(/\.[^.]+$/, '').slice(0, 18),
        sourceFile: file.name,
        url: dataUrl,
        kind: 'custom',
      };
      onAddCustomProduct(newAsset);
      onChange((prev) => ({ ...prev, selectedProductId: newAsset.id }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleBackgroundColorSelect = (hex: string) => {
    onChange((prev) => {
      const next: PosterConfig = { ...prev, backgroundColor: hex };
      // On photographic posters in Full Bleed mode, switching to a new brand color
      // activates Editorial Mat framing so the color choice is immediately visible.
      if (
        prev.layoutId !== 'product-collection' &&
        prev.backgroundTreatment === 'natural' &&
        hex.toLowerCase() !== prev.backgroundColor.toLowerCase()
      ) {
        next.backgroundTreatment = 'framed';
      }
      // On Poster 05 (catalogue), automatically ensure readable text contrast
      if (prev.layoutId === 'product-collection') {
        const light = isLightColor(hex);
        next.text = {
          ...prev.text,
          textColor: light ? '#1C1917' : '#F7F1E8',
          accentColor: light ? '#B82032' : '#E8BB4F',
        };
      }
      return next;
    });
  };

  const allProducts = [...PRODUCT_CATALOG, ...customProducts];

  return (
    <aside className="flex flex-col border-t border-white/10 bg-[#141311] lg:w-[356px] lg:shrink-0 lg:border-t-0 lg:border-l">
      {/* Inspector Tabs */}
      <div className="grid grid-cols-3 border-b border-white/10 p-1.5">
        {(
          [
            { id: 'copy', label: 'Copy & Logo', icon: Type },
            { id: 'layout', label: 'Type & Pos', icon: Sparkles },
            { id: 'media', label: 'Backdrop', icon: Palette },
          ] as const
        ).map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-[#F7F1E8] text-[#141311] shadow-sm'
                  : 'text-[#F7F1E8]/60 hover:bg-white/5 hover:text-[#F7F1E8]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Inspector Body */}
      <div className="studio-scroll flex-1 space-y-5 overflow-y-auto p-4">
        {copiedBanner && (
          <div className="rounded-lg border border-[#E8BB4F]/40 bg-[#E8BB4F]/10 px-3 py-2 text-xs text-[#E8BB4F]">
            {copiedBanner}
          </div>
        )}

        {tab === 'copy' && (
          <>
            {/* Master Artwork vs Typography toggle */}
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <div>
                <p className="text-xs font-medium text-[#F7F1E8]">
                  Editorial Text Overlay
                </p>
                <p className="text-[11px] text-[#F7F1E8]/45">
                  Toggle off for clean photographic artwork
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange((p) => ({
                    ...p,
                    text: { ...p.text, showAllText: !p.text.showAllText },
                  }))
                }
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  poster.text.showAllText
                    ? 'bg-[#B82032] text-[#F7F1E8]'
                    : 'bg-white/10 text-[#F7F1E8]/60'
                }`}
              >
                {poster.text.showAllText ? (
                  <>
                    <Eye className="h-3 w-3" /> Visible
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3 w-3" /> Artwork Only
                  </>
                )}
              </button>
            </div>

            {/* Promotional Headline */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  Promotional Headline
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, showHeadline: !p.text.showHeadline },
                    }))
                  }
                  className="text-[11px] text-[#F7F1E8]/50 hover:text-[#F7F1E8]"
                >
                  {poster.text.showHeadline ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type="text"
                value={poster.text.headline}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    text: { ...p.text, headline: e.target.value },
                  }))
                }
                placeholder="UNANA"
                className="w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-sm text-[#F7F1E8] placeholder:text-[#F7F1E8]/25 focus:border-[#B82032] focus:outline-none"
              />
            </div>

            {/* Countdown Tag */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  Countdown / Тоолол
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, showCountdown: !p.text.showCountdown },
                    }))
                  }
                  className="text-[11px] text-[#F7F1E8]/50 hover:text-[#F7F1E8]"
                >
                  {poster.text.showCountdown ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type="text"
                value={poster.text.countdown}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    text: { ...p.text, countdown: e.target.value },
                  }))
                }
                placeholder="ХЯМДРАЛ ЭХЭЛЛЭЭ"
                className="w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-sm font-medium text-[#E8BB4F] placeholder:text-[#F7F1E8]/25 focus:border-[#B82032] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {COUNTDOWN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        text: {
                          ...p.text,
                          countdown: preset,
                          showCountdown: true,
                        },
                      }))
                    }
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      poster.text.countdown === preset
                        ? 'border-[#E8BB4F] bg-[#E8BB4F]/20 text-[#E8BB4F]'
                        : 'border-white/10 bg-white/[0.03] text-[#F7F1E8]/60 hover:border-white/25 hover:text-[#F7F1E8]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Discount Percentage */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  Discount Callout
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, showDiscount: !p.text.showDiscount },
                    }))
                  }
                  className="text-[11px] text-[#F7F1E8]/50 hover:text-[#F7F1E8]"
                >
                  {poster.text.showDiscount ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                type="text"
                value={poster.text.discount}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    text: { ...p.text, discount: e.target.value },
                  }))
                }
                placeholder="UP TO 50% OFF"
                className="w-full rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-sm font-semibold text-[#F7F1E8] placeholder:text-[#F7F1E8]/25 focus:border-[#B82032] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {DISCOUNT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        text: { ...p.text, discount: preset, showDiscount: true },
                      }))
                    }
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                      poster.text.discount === preset
                        ? 'border-[#B82032] bg-[#B82032]/20 text-[#F7F1E8]'
                        : 'border-white/10 bg-white/[0.03] text-[#F7F1E8]/60 hover:border-white/25 hover:text-[#F7F1E8]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Subtitle */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  Editorial Subtitle
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, showSubtitle: !p.text.showSubtitle },
                    }))
                  }
                  className="text-[11px] text-[#F7F1E8]/50 hover:text-[#F7F1E8]"
                >
                  {poster.text.showSubtitle ? 'Hide' : 'Show'}
                </button>
              </div>
              <textarea
                rows={2}
                value={poster.text.subtitle}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    text: { ...p.text, subtitle: e.target.value },
                  }))
                }
                placeholder="A LITTLE MORE JOY, A LITTLE LESS PRICE."
                className="w-full resize-none rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-sm text-[#F7F1E8] placeholder:text-[#F7F1E8]/25 focus:border-[#B82032] focus:outline-none"
              />
            </div>

            {/* Footer */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  Campaign Footer
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, showFooter: !p.text.showFooter },
                    }))
                  }
                  className="text-[11px] text-[#F7F1E8]/50 hover:text-[#F7F1E8]"
                >
                  {poster.text.showFooter ? 'Hide' : 'Show'}
                </button>
              </div>
              <textarea
                rows={2}
                value={poster.text.footer}
                onChange={(e) =>
                  onChange((p) => ({
                    ...p,
                    text: { ...p.text, footer: e.target.value },
                  }))
                }
                placeholder={'Зүүн 4 зам, Хархорум плаза, 2 давхар, 201 тоот\nУтас: 8030-0604'}
                className="w-full resize-none rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs text-[#F7F1E8] placeholder:text-[#F7F1E8]/25 focus:border-[#B82032] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                onSyncCopyToAll();
                flashNotice('Бүх 8 постерт текст амжилттай шинэчлэгдлээ.');
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#F7F1E8]/85 transition-colors hover:border-white/25 hover:bg-white/[0.08]"
            >
              <Copy className="h-3.5 w-3.5" />
              Apply This Copy to All 8 Posters
            </button>

            {/* Brand Logo Upload */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  UNANA Brand Logo
                </span>
                {poster.logo.dataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        logo: { ...p.logo, dataUrl: null, fileName: null },
                      }))
                    }
                    className="flex items-center gap-1 text-[11px] text-[#B82032] hover:text-[#e34b5d]"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                )}
              </div>

              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/svg+xml,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />

              {!poster.logo.dataUrl ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        logo: {
                          ...p.logo,
                          dataUrl: BRAND_LOGO_URL,
                          fileName: 'unana-logo.png',
                        },
                      }))
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E8BB4F]/40 bg-[#E8BB4F]/10 px-3 py-2 text-xs font-medium text-[#E8BB4F] hover:bg-[#E8BB4F]/20"
                  >
                    Use Original UNANA Logo
                  </button>
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/20 bg-white/[0.02] px-4 py-3.5 text-center transition-colors hover:border-[#E8BB4F]/60 hover:bg-white/[0.04]"
                  >
                    <Upload className="h-4 w-4 text-[#E8BB4F]" />
                    <span className="text-xs font-medium text-[#F7F1E8]/85">
                      Upload Custom Logo
                    </span>
                    <span className="text-[10px] text-[#F7F1E8]/45">
                      Transparent PNG or SVG recommended
                    </span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-16 items-center justify-center rounded-lg border border-white/10 bg-black/40 p-1.5">
                      <img
                        src={poster.logo.dataUrl}
                        alt="Brand logo preview"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#F7F1E8]">
                        {poster.logo.fileName ?? 'Brand Logo'}
                      </p>
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="text-[11px] text-[#E8BB4F] hover:underline"
                      >
                        Replace file
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {LOGO_POSITIONS.map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            logo: { ...p.logo, position: pos.id },
                          }))
                        }
                        className={`rounded-md border py-1 text-[10px] font-medium transition-colors ${
                          poster.logo.position === pos.id
                            ? 'border-[#F7F1E8] bg-[#F7F1E8] text-[#141311]'
                            : 'border-white/10 text-[#F7F1E8]/65 hover:border-white/25'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#F7F1E8]/60">
                      <span>Logo Scale</span>
                      <span>{Math.round(poster.logo.scale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={1.8}
                      step={0.05}
                      value={poster.logo.scale}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          logo: { ...p.logo, scale: Number(e.target.value) },
                        }))
                      }
                      className="studio-slider w-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#F7F1E8]/60">
                      <span>Logo Opacity</span>
                      <span>{Math.round(poster.logo.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={poster.logo.opacity}
                      onChange={(e) =>
                        onChange((p) => ({
                          ...p,
                          logo: { ...p.logo, opacity: Number(e.target.value) },
                        }))
                      }
                      className="studio-slider w-full"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSyncLogoToAll();
                      flashNotice('UNANA лого бусад 7 постерт амжилттай тавигдлаа.');
                    }}
                    className="w-full rounded-lg border border-white/12 bg-white/[0.05] py-1.5 text-[11px] font-medium text-[#F7F1E8]/85 hover:bg-white/10"
                  >
                    Apply Logo to Posters 02–08
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'layout' && (
          <>
            {/* Typography Preset */}
            <div className="space-y-2">
              <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                Editorial Font Pairing
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {TYPOGRAPHY_PRESETS.map((preset) => {
                  const active = poster.text.typographyPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          text: { ...p.text, typographyPreset: preset.id },
                        }))
                      }
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-[#B82032] bg-[#B82032]/15 text-[#F7F1E8]'
                          : 'border-white/10 bg-white/[0.02] text-[#F7F1E8]/70 hover:border-white/25'
                      }`}
                    >
                      <span className="text-xs font-medium">{preset.label}</span>
                      <span className="text-[10px] text-[#F7F1E8]/45">
                        {preset.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Text Color & Accent Color */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  Text Ink Color
                </label>
                <span className="font-mono text-[10px] text-[#F7F1E8]/50">
                  {poster.text.textColor.toUpperCase()}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {TEXT_COLOR_SWATCHES.map((swatch) => {
                  const selected =
                    poster.text.textColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      onClick={() =>
                        onChange((p) => ({
                          ...p,
                          text: { ...p.text, textColor: swatch.hex },
                        }))
                      }
                      className={`h-7 w-7 rounded-full border transition-transform ${
                        selected
                          ? 'scale-110 border-[#E8BB4F] ring-2 ring-[#E8BB4F]/50'
                          : 'border-white/25 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
                <label
                  title="Custom text color"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-dashed border-white/30 text-[10px] text-[#F7F1E8]/70 hover:border-white/60"
                >
                  +
                  <input
                    type="color"
                    value={poster.text.textColor}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        text: { ...p.text, textColor: e.target.value },
                      }))
                    }
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {/* Alignment */}
            <div className="space-y-2">
              <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                Text Alignment
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'left', icon: AlignLeft, label: 'Left' },
                    { id: 'center', icon: AlignCenter, label: 'Center' },
                    { id: 'right', icon: AlignRight, label: 'Right' },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        text: {
                          ...p.text,
                          align: id,
                          offsetX:
                            id === 'center' ? 50 : id === 'left' ? 8 : 92,
                        },
                      }))
                    }
                    className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                      poster.text.align === id
                        ? 'border-[#F7F1E8] bg-[#F7F1E8] text-[#141311]'
                        : 'border-white/10 text-[#F7F1E8]/70 hover:border-white/25'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Position Presets + Fine X/Y Sliders */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                Text Positioning
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {TEXT_ANCHOR_PRESETS.map((anchor) => (
                  <button
                    key={anchor.label}
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        text: {
                          ...p.text,
                          align: anchor.align,
                          offsetX: anchor.offsetX,
                          offsetY: anchor.offsetY,
                        },
                      }))
                    }
                    className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[11px] text-[#F7F1E8]/75 hover:border-white/25 hover:bg-white/[0.06]"
                  >
                    {anchor.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                  <span>Horizontal Position (X)</span>
                  <span className="font-mono">{Math.round(poster.text.offsetX)}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={95}
                  step={1}
                  value={poster.text.offsetX}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, offsetX: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                  <span>Vertical Position (Y)</span>
                  <span className="font-mono">{Math.round(poster.text.offsetY)}%</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={82}
                  step={1}
                  value={poster.text.offsetY}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, offsetY: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>
            </div>

            {/* Typography Sizing */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                Typography Scale
              </label>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                  <span>Headline Size</span>
                  <span className="font-mono">
                    {Math.round(poster.text.headlineScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.6}
                  step={0.05}
                  value={poster.text.headlineScale}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, headlineScale: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                  <span>Discount Callout Size</span>
                  <span className="font-mono">
                    {Math.round(poster.text.discountScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.55}
                  step={0.05}
                  value={poster.text.discountScale}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, discountScale: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                  <span>Subtitle Size</span>
                  <span className="font-mono">
                    {Math.round(poster.text.subtitleScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.65}
                  max={1.5}
                  step={0.05}
                  value={poster.text.subtitleScale}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, subtitleScale: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                  <span>Headline Letter Spacing</span>
                  <span className="font-mono">
                    {poster.text.letterSpacing.toFixed(2)}em
                  </span>
                </div>
                <input
                  type="range"
                  min={0.04}
                  max={0.42}
                  step={0.02}
                  value={poster.text.letterSpacing}
                  onChange={(e) =>
                    onChange((p) => ({
                      ...p,
                      text: { ...p.text, letterSpacing: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider w-full"
                />
              </div>
            </div>
          </>
        )}

        {tab === 'media' && (
          <>
            {/* Background Color Controls */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  UNANA Brand Palette
                </label>
                <span className="font-mono text-[10px] text-[#F7F1E8]/50">
                  {poster.backgroundColor.toUpperCase()}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {BRAND_PALETTE.map((swatch) => {
                  const selected =
                    poster.backgroundColor.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => handleBackgroundColorSelect(swatch.hex)}
                      className={`group flex flex-col items-center gap-1 rounded-lg border p-1.5 transition-all ${
                        selected
                          ? 'border-[#E8BB4F] bg-white/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-7 w-full rounded-md border border-white/15"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span className="w-full truncate text-center text-[9px] text-[#F7F1E8]/70">
                        {swatch.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                <span className="text-xs text-[#F7F1E8]/75">Custom Backdrop Color</span>
                <label className="flex cursor-pointer items-center gap-2">
                  <span
                    className="h-5 w-8 rounded border border-white/25"
                    style={{ backgroundColor: poster.backgroundColor }}
                  />
                  <input
                    type="color"
                    value={poster.backgroundColor}
                    onChange={(e) => handleBackgroundColorSelect(e.target.value)}
                    className="sr-only"
                  />
                </label>
              </div>

              {poster.layoutId !== 'product-collection' && (
                <div className="space-y-2">
                  <label className="text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                    Backdrop Treatment
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BACKGROUND_TREATMENTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          onChange((p) => ({
                            ...p,
                            backgroundTreatment: item.id,
                          }))
                        }
                        className={`rounded-lg border py-1.5 text-[11px] font-medium transition-colors ${
                          poster.backgroundTreatment === item.id
                            ? 'border-[#F7F1E8] bg-[#F7F1E8] text-[#141311]'
                            : 'border-white/10 text-[#F7F1E8]/70 hover:border-white/25'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(poster.backgroundTreatment === 'framed' ||
                poster.layoutId === 'product-collection') && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                    <span>
                      {poster.layoutId === 'product-collection'
                        ? 'Catalogue Margin'
                        : 'Editorial Mat Width'}
                    </span>
                    <span className="font-mono">{poster.frameWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min={18}
                    max={84}
                    step={2}
                    value={poster.frameWidth}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        frameWidth: Number(e.target.value),
                      }))
                    }
                    className="studio-slider w-full"
                  />
                </div>
              )}

              {poster.layoutId === 'product-collection' && (
                <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="text-xs text-[#F7F1E8]/80">
                    Show Panel Index Captions
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange((p) => ({
                        ...p,
                        showCollectionCaptions: !p.showCollectionCaptions,
                      }))
                    }
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      poster.showCollectionCaptions
                        ? 'bg-[#B82032] text-[#F7F1E8]'
                        : 'bg-white/10 text-[#F7F1E8]/55'
                    }`}
                  >
                    {poster.showCollectionCaptions ? 'On' : 'Off'}
                  </button>
                </div>
              )}
            </div>

            {/* Product Image Selection */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#F7F1E8]/65 uppercase">
                  <ImageIcon className="h-3.5 w-3.5" />
                  Product Image Selection
                </label>
                <button
                  type="button"
                  onClick={() => productInputRef.current?.click()}
                  className="flex items-center gap-1 text-[11px] font-medium text-[#E8BB4F] hover:underline"
                >
                  <Upload className="h-3 w-3" /> Add Photo
                </button>
              </div>

              <input
                ref={productInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCustomProductUpload}
                className="hidden"
              />

              <div className="grid grid-cols-2 gap-2">
                {/* Campaign Editorial Default */}
                <button
                  type="button"
                  onClick={() =>
                    onChange((p) => ({ ...p, selectedProductId: 'campaign' }))
                  }
                  className={`flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
                    poster.selectedProductId === 'campaign'
                      ? 'border-[#B82032] bg-[#B82032]/15 ring-1 ring-[#B82032]'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-black/30">
                    <img
                      src={poster.defaultArtworkUrl}
                      alt={poster.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-2">
                    <p className="truncate text-[11px] font-medium text-[#F7F1E8]">
                      Campaign Shoot
                    </p>
                    <p className="truncate text-[9px] text-[#F7F1E8]/45">
                      Concept {poster.code} Default
                    </p>
                  </div>
                </button>

                {allProducts.map((item) => {
                  const selected = poster.selectedProductId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onChange((p) => ({ ...p, selectedProductId: item.id }))
                      }
                      className={`flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
                        selected
                          ? 'border-[#B82032] bg-[#B82032]/15 ring-1 ring-[#B82032]'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F7F1E8]/10">
                        <img
                          src={item.url}
                          alt={item.label}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[11px] font-medium text-[#F7F1E8]">
                          {item.shortLabel}
                        </p>
                        <p className="truncate text-[9px] text-[#F7F1E8]/45">
                          {item.kind === 'original'
                            ? 'Original Upload'
                            : item.kind === 'custom'
                              ? 'Custom Upload'
                              : 'Clean Studio'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Product Framing Controls */}
              <div className="space-y-2.5 pt-2">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                    <span>Photography Zoom</span>
                    <span className="font-mono">
                      {Math.round(poster.imageScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.35}
                    step={0.02}
                    value={poster.imageScale}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        imageScale: Number(e.target.value),
                      }))
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[#F7F1E8]/60">
                    <span>Vertical Framing Offset</span>
                    <span className="font-mono">
                      {poster.imageOffsetY > 0
                        ? `+${poster.imageOffsetY}%`
                        : `${poster.imageOffsetY}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-16}
                    max={16}
                    step={1}
                    value={poster.imageOffsetY}
                    onChange={(e) =>
                      onChange((p) => ({
                        ...p,
                        imageOffsetY: Number(e.target.value),
                      }))
                    }
                    className="studio-slider w-full"
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Inspector Footer Action */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={onResetPoster}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] py-2 text-xs font-medium text-[#F7F1E8]/70 transition-colors hover:border-white/25 hover:bg-white/[0.07] hover:text-[#F7F1E8]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Poster {poster.code} to Art Direction Default
        </button>
      </div>
    </aside>
  );
}
