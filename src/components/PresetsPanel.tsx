import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { applyPreset, PRESETS } from '../data/presets';
import { createScaledCanvas, WebGLImageProcessor } from '../engine/webglProcessor';
import { createDefaultAdjustments } from '../types/editor';

interface PresetsPanelProps {
  sourceImage: HTMLImageElement | null;
  activePresetId: string | null;
  onSelectPreset: (presetId: string) => void;
  onResetLook: () => void;
}

export const PresetsPanel: React.FC<PresetsPanelProps> = ({
  sourceImage,
  activePresetId,
  onSelectPreset,
  onResetLook,
}) => {
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!sourceImage) return;
    let cancelled = false;

    const generate = () => {
      const { canvas: small, width, height } = createScaledCanvas(
        sourceImage,
        sourceImage.naturalWidth,
        sourceImage.naturalHeight,
        160
      );
      const offscreen = document.createElement('canvas');
      let processor: WebGLImageProcessor | null = null;
      try {
        processor = new WebGLImageProcessor(offscreen);
        processor.setSource(small, width, height);
        const baseTransform = createDefaultAdjustments().transform;
        const nextThumbs: Record<string, string> = {};

        for (const preset of PRESETS) {
          const adj = applyPreset(preset.id, baseTransform);
          processor.render(adj);
          nextThumbs[preset.id] = offscreen.toDataURL('image/jpeg', 0.78);
        }

        if (!cancelled) {
          setThumbnails(nextThumbs);
        }
      } catch {
        // Ignore if WebGL unavailable
      } finally {
        processor?.dispose();
      }
    };

    const raf = requestAnimationFrame(generate);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [sourceImage]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Studio Presets
          </h3>
          <p className="text-[11px] text-zinc-500">Tap to apply, then fine-tune any slider</p>
        </div>
        <button
          type="button"
          onClick={onResetLook}
          disabled={!activePresetId}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-35 disabled:pointer-events-none text-zinc-300 transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset Look
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 gap-2.5">
        {PRESETS.map((preset) => {
          const isActive = activePresetId === preset.id;
          const thumb = thumbnails[preset.id];
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              className={`group relative rounded-xl overflow-hidden border text-left transition cursor-pointer ${
                isActive
                  ? 'border-cyan-400 ring-1 ring-cyan-400/50 bg-cyan-500/10'
                  : 'border-white/[0.08] bg-white/[0.03] hover:border-white/25'
              }`}
            >
              <div className="aspect-[16/10] bg-zinc-900 overflow-hidden">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={preset.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                  />
                ) : (
                  <div className="w-full h-full animate-pulse bg-white/[0.04]" />
                )}
              </div>
              <div className="px-2.5 py-2 flex items-center justify-between gap-1">
                <span className="text-xs font-medium text-zinc-100 truncate">
                  {preset.name}
                </span>
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: preset.badgeColor }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
