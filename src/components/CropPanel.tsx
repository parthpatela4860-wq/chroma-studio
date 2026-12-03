import React from 'react';
import {
  Check,
  FlipHorizontal,
  FlipVertical,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import type { CropRect, TransformState } from '../types/editor';

export type AspectPreset = 'free' | '1:1' | '4:5' | '3:4' | '16:9' | '9:16';

export const ASPECT_RATIOS: { id: AspectPreset; label: string; ratio: number | null }[] = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
];

interface CropPanelProps {
  aspect: AspectPreset;
  draftCrop: CropRect;
  transform: TransformState;
  imageAspect: number; // width / height of rotated uncropped image
  onSelectAspect: (preset: AspectPreset) => void;
  onRotateLeft: () => void;
  onRotateRight: () => void;
  onFlipH: () => void;
  onFlipV: () => void;
  onApplyCrop: () => void;
  onResetCrop: () => void;
}

export function computeCropForAspect(
  targetRatio: number,
  imageAspect: number
): CropRect {
  // Normalized crop rectangle in [0,1]x[0,1] where pixel aspect = (w * imageAspect) / h = targetRatio
  const normalizedRatio = targetRatio / imageAspect;
  let width = 1;
  let height = 1;
  if (normalizedRatio > 1) {
    // Wider than image
    width = 1;
    height = 1 / normalizedRatio;
  } else {
    height = 1;
    width = normalizedRatio;
  }
  return {
    x: (1 - width) / 2,
    y: (1 - height) / 2,
    width,
    height,
  };
}

export const CropPanel: React.FC<CropPanelProps> = ({
  aspect,
  draftCrop,
  transform,
  onSelectAspect,
  onRotateLeft,
  onRotateRight,
  onFlipH,
  onFlipV,
  onApplyCrop,
  onResetCrop,
}) => {
  const isCropChanged =
    Math.abs(draftCrop.x - transform.crop.x) > 0.002 ||
    Math.abs(draftCrop.y - transform.crop.y) > 0.002 ||
    Math.abs(draftCrop.width - transform.crop.width) > 0.002 ||
    Math.abs(draftCrop.height - transform.crop.height) > 0.002;

  const isNotFull =
    transform.crop.x > 0.002 ||
    transform.crop.y > 0.002 ||
    transform.crop.width < 0.998 ||
    transform.crop.height < 0.998 ||
    transform.rotation !== 0 ||
    transform.flipH ||
    transform.flipV;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Crop &amp; Transform
          </h3>
          <p className="text-[11px] text-zinc-500">Drag frame on photo to preview crop</p>
        </div>
        <button
          type="button"
          onClick={onResetCrop}
          disabled={!isNotFull && !isCropChanged}
          className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Aspect Ratios */}
      <div>
        <div className="text-[11px] font-medium text-zinc-400 mb-2">Aspect Ratio</div>
        <div className="grid grid-cols-3 gap-2">
          {ASPECT_RATIOS.map((item) => {
            const active = aspect === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectAspect(item.id)}
                className={`py-2 px-3 rounded-xl text-xs font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-white/[0.04] border-white/[0.07] text-zinc-300 hover:bg-white/[0.08]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Rotate & Flip */}
      <div>
        <div className="text-[11px] font-medium text-zinc-400 mb-2">Orientation</div>
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={onRotateLeft}
            title="Rotate Left 90°"
            className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] text-zinc-200 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="text-[10px]">-90°</span>
          </button>
          <button
            type="button"
            onClick={onRotateRight}
            title="Rotate Right 90°"
            className="flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] text-zinc-200 transition cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
            <span className="text-[10px]">+90°</span>
          </button>
          <button
            type="button"
            onClick={onFlipH}
            title="Flip Horizontal"
            className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border transition cursor-pointer ${
              transform.flipH
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.07] text-zinc-200'
            }`}
          >
            <FlipHorizontal className="w-4 h-4" />
            <span className="text-[10px]">Flip H</span>
          </button>
          <button
            type="button"
            onClick={onFlipV}
            title="Flip Vertical"
            className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border transition cursor-pointer ${
              transform.flipV
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.07] text-zinc-200'
            }`}
          >
            <FlipVertical className="w-4 h-4" />
            <span className="text-[10px]">Flip V</span>
          </button>
        </div>
      </div>

      {/* Apply Crop Button */}
      <button
        type="button"
        onClick={onApplyCrop}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:brightness-110 text-white text-xs font-semibold shadow-lg shadow-cyan-500/20 transition cursor-pointer"
      >
        <Check className="w-4 h-4" />
        Apply Crop Preview
      </button>
    </div>
  );
};
