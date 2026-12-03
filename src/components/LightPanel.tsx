import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { LightAdjustments } from '../types/editor';
import { StudioSlider } from './StudioSlider';

interface LightPanelProps {
  light: LightAdjustments;
  onChange: (key: keyof LightAdjustments, value: number) => void;
  onCommit: () => void;
  onResetKey: (key: keyof LightAdjustments) => void;
  onResetAll: () => void;
}

const LIGHT_CONTROLS: { key: keyof LightAdjustments; label: string; accent: string }[] = [
  { key: 'exposure', label: 'Exposure', accent: '#f8fafc' },
  { key: 'brightness', label: 'Brightness', accent: '#fde047' },
  { key: 'contrast', label: 'Contrast', accent: '#38bdf8' },
  { key: 'highlights', label: 'Highlights', accent: '#e2e8f0' },
  { key: 'shadows', label: 'Shadows', accent: '#818cf8' },
  { key: 'whites', label: 'Whites', accent: '#ffffff' },
  { key: 'blacks', label: 'Blacks', accent: '#64748b' },
];

export const LightPanel: React.FC<LightPanelProps> = ({
  light,
  onChange,
  onCommit,
  onResetKey,
  onResetAll,
}) => {
  const hasChanges = Object.values(light).some((v) => v !== 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Light &amp; Tone
          </h3>
          <p className="text-[11px] text-zinc-500">Double-click any slider to reset</p>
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
        {LIGHT_CONTROLS.map((ctrl) => (
          <StudioSlider
            key={ctrl.key}
            label={ctrl.label}
            value={light[ctrl.key]}
            accentColor={ctrl.accent}
            onChange={(val) => onChange(ctrl.key, val)}
            onCommit={onCommit}
            onReset={() => onResetKey(ctrl.key)}
          />
        ))}
      </div>
    </div>
  );
};
