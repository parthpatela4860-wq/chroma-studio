import React, { useState } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import {
  exportEditedImage,
  getTransformedDimensions,
} from '../engine/webglProcessor';
import type { EditorAdjustments, ExportFormat } from '../types/editor';

interface ExportModalProps {
  projectName: string;
  sourceImage: HTMLImageElement;
  adjustments: EditorAdjustments;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  projectName,
  sourceImage,
  adjustments,
  onClose,
}) => {
  const defaultBase = projectName.replace(/\.[^.]+$/, '') || 'chroma-edit';
  const [filename, setFilename] = useState(`${defaultBase}-chroma`);
  const [format, setFormat] = useState<ExportFormat>('image/jpeg');
  const [quality, setQuality] = useState(92);
  const [resolutionMode, setResolutionMode] = useState<'original' | 'high' | 'web'>('original');
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dims = getTransformedDimensions(
    sourceImage.naturalWidth,
    sourceImage.naturalHeight,
    adjustments.transform
  );

  const maxDimMap = {
    original: null,
    high: 2048,
    web: 1280,
  };

  const getEstimatedDims = () => {
    const limit = maxDimMap[resolutionMode];
    if (!limit || Math.max(dims.width, dims.height) <= limit) {
      return dims;
    }
    const scale = limit / Math.max(dims.width, dims.height);
    return {
      width: Math.round(dims.width * scale),
      height: Math.round(dims.height * scale),
    };
  };

  const est = getEstimatedDims();

  const handleExport = async () => {
    setIsExporting(true);
    setError(null);
    try {
      const blob = await exportEditedImage(
        sourceImage,
        sourceImage.naturalWidth,
        sourceImage.naturalHeight,
        adjustments,
        format,
        quality / 100,
        maxDimMap[resolutionMode]
      );

      const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
      const safeName = (filename.trim() || 'chroma-edit').replace(/[<>:"/\\|?*]+/g, '-');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#15171e] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Export Photo</h2>
            <p className="text-xs text-zinc-400">
              Output size: <span className="font-mono text-zinc-200">{est.width} × {est.height} px</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filename */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">Filename</label>
          <input
            type="text"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-white/10 text-sm text-white focus:outline-none focus:border-cyan-400"
          />
        </div>

        {/* Format */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">Format</label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'image/jpeg', label: 'JPG' },
                { id: 'image/png', label: 'PNG' },
                { id: 'image/webp', label: 'WebP' },
              ] as { id: ExportFormat; label: string }[]
            ).map((fmt) => (
              <button
                key={fmt.id}
                type="button"
                onClick={() => setFormat(fmt.id)}
                className={`py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  format === fmt.id
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-white/[0.04] border-white/[0.07] text-zinc-300 hover:bg-white/[0.08]'
                }`}
              >
                {fmt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Quality Slider */}
        {format !== 'image/png' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300">Image Quality</span>
              <span className="font-mono text-zinc-100">{quality}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="studio-slider w-full h-6 bg-white/10 rounded-full px-1"
            />
          </div>
        )}

        {/* Resolution */}
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-zinc-300">Resolution</label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setResolutionMode('original')}
              className={`py-2 px-2 rounded-xl text-xs font-medium border transition cursor-pointer ${
                resolutionMode === 'original'
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-white/[0.04] border-white/[0.07] text-zinc-300 hover:bg-white/[0.08]'
              }`}
            >
              Original
            </button>
            <button
              type="button"
              onClick={() => setResolutionMode('high')}
              className={`py-2 px-2 rounded-xl text-xs font-medium border transition cursor-pointer ${
                resolutionMode === 'high'
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-white/[0.04] border-white/[0.07] text-zinc-300 hover:bg-white/[0.08]'
              }`}
            >
              High (2K)
            </button>
            <button
              type="button"
              onClick={() => setResolutionMode('web')}
              className={`py-2 px-2 rounded-xl text-xs font-medium border transition cursor-pointer ${
                resolutionMode === 'web'
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-white/[0.04] border-white/[0.07] text-zinc-300 hover:bg-white/[0.08]'
              }`}
            >
              Web (1280px)
            </button>
          </div>
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <button
          type="button"
          disabled={isExporting}
          onClick={handleExport}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 hover:brightness-110 disabled:opacity-60 text-white text-sm font-semibold shadow-lg shadow-cyan-500/25 transition cursor-pointer"
        >
          {isExporting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Rendering Full Resolution...
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              Export {format === 'image/png' ? 'PNG' : format === 'image/webp' ? 'WebP' : 'JPG'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};
