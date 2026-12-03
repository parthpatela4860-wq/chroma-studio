import React, { useRef, useState } from 'react';
import type { CropRect } from '../types/editor';

interface CropOverlayProps {
  crop: CropRect;
  aspectRatio: number | null; // target pixel width/height
  containerWidth: number;
  containerHeight: number;
  onChange: (next: CropRect) => void;
}

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se';

export const CropOverlay: React.FC<CropOverlayProps> = ({
  crop,
  aspectRatio,
  containerWidth,
  containerHeight,
  onChange,
}) => {
  const dragRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
  } | null>(null);
  const [activeHandle, setActiveHandle] = useState<DragHandle | null>(null);

  const imageAspect = containerWidth / Math.max(1, containerHeight);

  const startDrag = (handle: DragHandle, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setActiveHandle(handle);
    dragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = (e.clientX - drag.startX) / Math.max(1, containerWidth);
    const dy = (e.clientY - drag.startY) / Math.max(1, containerHeight);
    const s = drag.startCrop;
    const minSize = 0.08;

    let { x, y, width, height } = s;

    if (drag.handle === 'move') {
      x = Math.max(0, Math.min(1 - width, s.x + dx));
      y = Math.max(0, Math.min(1 - height, s.y + dy));
      onChange({ x, y, width, height });
      return;
    }

    if (drag.handle === 'se') {
      width = Math.max(minSize, Math.min(1 - s.x, s.width + dx));
      height = Math.max(minSize, Math.min(1 - s.y, s.height + dy));
    } else if (drag.handle === 'sw') {
      const nextX = Math.max(0, Math.min(s.x + s.width - minSize, s.x + dx));
      width = s.x + s.width - nextX;
      x = nextX;
      height = Math.max(minSize, Math.min(1 - s.y, s.height + dy));
    } else if (drag.handle === 'ne') {
      width = Math.max(minSize, Math.min(1 - s.x, s.width + dx));
      const nextY = Math.max(0, Math.min(s.y + s.height - minSize, s.y + dy));
      height = s.y + s.height - nextY;
      y = nextY;
    } else if (drag.handle === 'nw') {
      const nextX = Math.max(0, Math.min(s.x + s.width - minSize, s.x + dx));
      const nextY = Math.max(0, Math.min(s.y + s.height - minSize, s.y + dy));
      width = s.x + s.width - nextX;
      height = s.y + s.height - nextY;
      x = nextX;
      y = nextY;
    }

    if (aspectRatio) {
      const normRatio = aspectRatio / imageAspect;
      height = width / normRatio;
      if (y + height > 1) {
        height = 1 - y;
        width = height * normRatio;
      }
      if (x + width > 1) {
        width = 1 - x;
        height = width / normRatio;
      }
    }

    onChange({
      x: Math.max(0, x),
      y: Math.max(0, y),
      width: Math.max(minSize, Math.min(1 - x, width)),
      height: Math.max(minSize, Math.min(1 - y, height)),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
    setActiveHandle(null);
  };

  return (
    <div
      className="absolute inset-0 select-none touch-none"
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {/* Dimmed outside regions */}
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{ top: 0, left: 0, right: 0, height: `${crop.y * 100}%` }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          top: `${(crop.y + crop.height) * 100}%`,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          top: `${crop.y * 100}%`,
          left: 0,
          width: `${crop.x * 100}%`,
          height: `${crop.height * 100}%`,
        }}
      />
      <div
        className="absolute bg-black/60 pointer-events-none"
        style={{
          top: `${crop.y * 100}%`,
          left: `${(crop.x + crop.width) * 100}%`,
          right: 0,
          height: `${crop.height * 100}%`,
        }}
      />

      {/* Crop Frame */}
      <div
        onPointerDown={(e) => startDrag('move', e)}
        className={`absolute border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)] cursor-move ${
          activeHandle ? 'ring-1 ring-cyan-400' : ''
        }`}
        style={{
          left: `${crop.x * 100}%`,
          top: `${crop.y * 100}%`,
          width: `${crop.width * 100}%`,
          height: `${crop.height * 100}%`,
        }}
      >
        {/* Rule of thirds grid */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="border border-white/20" />
          ))}
        </div>

        {/* Corner Handles */}
        {(
          [
            { id: 'nw', pos: '-top-2 -left-2 cursor-nwse-resize' },
            { id: 'ne', pos: '-top-2 -right-2 cursor-nesw-resize' },
            { id: 'sw', pos: '-bottom-2 -left-2 cursor-nesw-resize' },
            { id: 'se', pos: '-bottom-2 -right-2 cursor-nwse-resize' },
          ] as { id: DragHandle; pos: string }[]
        ).map((h) => (
          <div
            key={h.id}
            onPointerDown={(e) => startDrag(h.id, e)}
            className={`absolute w-5 h-5 rounded-full bg-white border-2 border-zinc-900 shadow-md ${h.pos}`}
          />
        ))}
      </div>
    </div>
  );
};
