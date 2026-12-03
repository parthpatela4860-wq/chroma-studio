import React from 'react';

interface ChromaLogoProps {
  size?: number;
  showText?: boolean;
  showTagline?: boolean;
}

export const ChromaLogo: React.FC<ChromaLogoProps> = ({
  size = 34,
  showText = true,
  showTagline = false,
}) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className="relative flex items-center justify-center rounded-xl bg-white/[0.04] border border-white/10 shadow-lg shadow-black/40"
        style={{ width: size + 8, height: size + 8 }}
      >
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="chroma-aperture-grad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="28%" stopColor="#f59e0b" />
              <stop offset="55%" stopColor="#10b981" />
              <stop offset="78%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          <circle
            cx="32"
            cy="32"
            r="23"
            stroke="url(#chroma-aperture-grad)"
            strokeWidth="3.5"
            opacity="0.95"
          />
          <g stroke="url(#chroma-aperture-grad)" strokeWidth="2.4" strokeLinecap="round" opacity="0.88">
            <path d="M32 12 L40 26.5" />
            <path d="M49.3 22 L34 28.5" />
            <path d="M49.3 42 L34 35.5" />
            <path d="M32 52 L24 37.5" />
            <path d="M14.7 42 L30 35.5" />
            <path d="M14.7 22 L30 28.5" />
          </g>
          <circle
            cx="32"
            cy="32"
            r="6.2"
            fill="#0e0f12"
            stroke="url(#chroma-aperture-grad)"
            strokeWidth="2.4"
          />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className="text-sm sm:text-base font-semibold tracking-[0.18em] text-zinc-100 leading-none">
            CHROMA <span className="text-zinc-400 font-light">STUDIO</span>
          </span>
          {showTagline && (
            <span className="text-[11px] tracking-wide text-zinc-400 mt-1">
              Your Colors. Your Vision.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
