import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  COLOR_BANDS,
  type ColorBandAdjustment,
  type ColorBandId,
  type ColorMixerState,
} from '../types/editor';
import { StudioSlider } from './StudioSlider';

interface ColorMixerPanelProps {
  mixer: ColorMixerState;
  onChange: (band: ColorBandId, key: keyof ColorBandAdjustment, value: number) => void;
  onCommit: () => void;
  onResetBand: (band: ColorBandId) => void;
  onResetAll: () => void;
}

export const ColorMixerPanel: React.FC<ColorMixerPanelProps> = ({
  mixer,
  onChange,
  onCommit,
  onResetBand,
  onResetAll,
}) => {
  const [selectedBand, setSelectedBand] = useState<ColorBandId>('green');
  const activeBandMeta = COLOR_BANDS.find((b) => b.id === selectedBand)!;
  const activeValues = mixer[selectedBand];

  const isBandModified = (id: ColorBandId) => {
    const b = mixer[id];
    return b.hue !== 0 || b.saturation !== 0 || b.luminance !== 0;
  };

  const hasAnyChanges = COLOR_BANDS.some((b) => isBandModified(b.id));
  const selectedModified = isBandModified(selectedBand);

  const hueLeft = `hsl(${(activeBandMeta.centerHue - 36 + 360) % 360}, 85%, 55%)`;
  const hueMid = activeBandMeta.hex;
  const hueRight = `hsl(${(activeBandMeta.centerHue + 36) % 360}, 85%, 55%)`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            HSL Color Mixer
          </h3>
          <p className="text-[11px] text-zinc-500">Selective 8-channel color grading</p>
        </div>
        <button
          type="button"
          onClick={onResetAll}
          disabled={!hasAnyChanges}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-35 disabled:pointer-events-none text-zinc-300 transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset All
        </button>
      </div>

      {/* Color Selection Circles */}
      <div className="grid grid-cols-8 gap-1.5 py-1">
        {COLOR_BANDS.map((band) => {
          const isActive = band.id === selectedBand;
          const modified = isBandModified(band.id);
          return (
            <button
              key={band.id}
              type="button"
              onClick={() => setSelectedBand(band.id)}
              title={band.label}
              aria-label={`Select ${band.label}`}
              className="group relative flex flex-col items-center gap-1 py-1 cursor-pointer"
            >
              <span
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full transition-all duration-150 ${
                  isActive
                    ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#14161c]'
                    : 'opacity-80 hover:opacity-100 hover:scale-105'
                }`}
                style={{ backgroundColor: band.hex }}
              />
              {modified && (
                <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Color Header */}
      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: activeBandMeta.hex }}
          />
          <span className="text-xs font-semibold text-zinc-100">
            {activeBandMeta.label} Channel
          </span>
        </div>
        <button
          type="button"
          onClick={() => onResetBand(selectedBand)}
          disabled={!selectedModified}
          className="text-[11px] text-zinc-400 hover:text-white disabled:opacity-35 disabled:pointer-events-none transition cursor-pointer"
        >
          Reset {activeBandMeta.label}
        </button>
      </div>

      {/* Hue, Saturation, Luminance Sliders */}
      <div className="space-y-3.5">
        <StudioSlider
          label="Hue"
          value={activeValues.hue}
          trackGradient={`linear-gradient(90deg, ${hueLeft} 0%, ${hueMid} 50%, ${hueRight} 100%)`}
          onChange={(val) => onChange(selectedBand, 'hue', val)}
          onCommit={onCommit}
          onReset={() => {
            onChange(selectedBand, 'hue', 0);
            onCommit();
          }}
        />
        <StudioSlider
          label="Saturation"
          value={activeValues.saturation}
          trackGradient={`linear-gradient(90deg, #52525b 0%, ${activeBandMeta.hex} 100%)`}
          onChange={(val) => onChange(selectedBand, 'saturation', val)}
          onCommit={onCommit}
          onReset={() => {
            onChange(selectedBand, 'saturation', 0);
            onCommit();
          }}
        />
        <StudioSlider
          label="Luminance"
          value={activeValues.luminance}
          trackGradient={`linear-gradient(90deg, #09090b 0%, ${activeBandMeta.hex} 50%, #f4f4f5 100%)`}
          onChange={(val) => onChange(selectedBand, 'luminance', val)}
          onCommit={onCommit}
          onReset={() => {
            onChange(selectedBand, 'luminance', 0);
            onCommit();
          }}
        />
      </div>
    </div>
  );
};
