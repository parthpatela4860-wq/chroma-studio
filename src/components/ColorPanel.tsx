import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { ColorAdjustments } from '../types/editor';
import { StudioSlider } from './StudioSlider';

interface ColorPanelProps {
  color: ColorAdjustments;
  onChange: (key: keyof ColorAdjustments, value: number) => void;
  onCommit: () => void;
  onResetKey: (key: keyof ColorAdjustments) => void;
  onResetAll: () => void;
}

export const ColorPanel: React.FC<ColorPanelProps> = ({
  color,
  onChange,
  onCommit,
  onResetKey,
  onResetAll,
}) => {
  const hasChanges = Object.values(color).some((v) => v !== 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Color Balance
          </h3>
          <p className="text-[11px] text-zinc-500">White balance &amp; global chroma</p>
        </div>
        <button
          type="button"
          onClick={onResetAll}
          disabled={!hasChanges}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-35 disabled:pointer-events-none text-zinc-300 transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Reset All
        </button>
      </div>

      <div className="space-y-3.5">
        <StudioSlider
          label="Temperature"
          value={color.temperature}
          trackGradient="linear-gradient(90deg, #3b82f6 0%, #3f3f46 50%, #f59e0b 100%)"
          onChange={(val) => onChange('temperature', val)}
          onCommit={onCommit}
          onReset={() => onResetKey('temperature')}
        />
        <StudioSlider
          label="Tint"
          value={color.tint}
          trackGradient="linear-gradient(90deg, #10b981 0%, #3f3f46 50%, #ec4899 100%)"
          onChange={(val) => onChange('tint', val)}
          onCommit={onCommit}
          onReset={() => onResetKey('tint')}
        />
        <StudioSlider
          label="Vibrance"
          value={color.vibrance}
          accentColor="#a855f7"
          onChange={(val) => onChange('vibrance', val)}
          onCommit={onCommit}
          onReset={() => onResetKey('vibrance')}
        />
        <StudioSlider
          label="Saturation"
          value={color.saturation}
          trackGradient="linear-gradient(90deg, #52525b 0%, #71717a 50%, #f43f5e 75%, #06b6d4 100%)"
          onChange={(val) => onChange('saturation', val)}
          onCommit={onCommit}
          onReset={() => onResetKey('saturation')}
        />
      </div>
    </div>
  );
};
