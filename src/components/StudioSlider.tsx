import React, { useRef } from 'react';

interface StudioSliderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  defaultValue?: number;
  trackGradient?: string;
  accentColor?: string;
  onChange: (value: number) => void;
  onCommit: () => void;
  onReset: () => void;
}

export const StudioSlider: React.FC<StudioSliderProps> = ({
  label,
  value,
  min = -100,
  max = 100,
  defaultValue = 0,
  trackGradient,
  accentColor = '#38bdf8',
  onChange,
  onCommit,
  onReset,
}) => {
  const lastTapRef = useRef<number>(0);
  const range = max - min;
  const pct = ((value - min) / range) * 100;
  const zeroPct = ((defaultValue - min) / range) * 100;

  const handleTouchEnd = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      onReset();
    }
    lastTapRef.current = now;
    onCommit();
  };

  const fillLeft = Math.min(pct, zeroPct);
  const fillWidth = Math.abs(pct - zeroPct);

  return (
    <div className="space-y-1.5 select-none">
      <div className="flex items-center justify-between text-xs">
        <button
          type="button"
          onDoubleClick={onReset}
          onClick={() => {
            if (value !== defaultValue) {
              // Single click on label doesn't reset accidentally; double click/tap resets
            }
          }}
          title="Double-click to reset"
          className="text-zinc-300 font-medium tracking-wide hover:text-white transition text-left"
        >
          {label}
        </button>

        <div className="flex items-center gap-2">
          {value !== defaultValue && (
            <button
              type="button"
              onClick={onReset}
              className="text-[10px] text-zinc-500 hover:text-zinc-200 transition cursor-pointer"
              title={`Reset ${label}`}
            >
              Reset
            </button>
          )}
          <span
            className={`font-mono text-[11px] min-w-[2.4rem] text-right tabular-nums ${
              value === defaultValue ? 'text-zinc-500' : 'text-zinc-100 font-semibold'
            }`}
          >
            {value > 0 ? `+${value}` : value}
          </span>
        </div>
      </div>

      <div
        className="relative h-7 flex items-center"
        onDoubleClick={onReset}
      >
        {/* Base Track */}
        <div
          className="absolute inset-x-0 h-1.5 rounded-full overflow-hidden bg-white/[0.08]"
          style={trackGradient ? { background: trackGradient } : undefined}
        >
          {!trackGradient && (
            <div
              className="absolute top-0 bottom-0 rounded-full transition-[background-color]"
              style={{
                left: `${fillLeft}%`,
                width: `${fillWidth}%`,
                backgroundColor: accentColor,
              }}
            />
          )}
        </div>

        {/* Center notch */}
        {min < 0 && max > 0 && (
          <div
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-0.5 h-2.5 bg-white/25 rounded-full"
            style={{ left: `${zeroPct}%` }}
          />
        )}

        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))}
          onMouseUp={onCommit}
          onTouchEnd={handleTouchEnd}
          onKeyUp={onCommit}
          className="studio-slider relative z-10 w-full h-7"
        />
      </div>
    </div>
  );
};
