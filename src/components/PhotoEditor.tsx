import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Columns2,
  Crop as CropIcon,
  Download,
  Eye,
  Palette,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  SunMedium,
  Undo2,
} from 'lucide-react';
import { applyPreset } from '../data/presets';
import {
  createScaledCanvas,
  getTransformedDimensions,
  WebGLImageProcessor,
} from '../engine/webglProcessor';
import {
  cloneAdjustments,
  type ColorAdjustments,
  type ColorBandAdjustment,
  type ColorBandId,
  createDefaultAdjustments,
  createDefaultMixer,
  type CropRect,
  type EditorAdjustments,
  type EditorCategory,
  type LightAdjustments,
  type ProjectRecord,
} from '../types/editor';
import { ColorMixerPanel } from './ColorMixerPanel';
import { ColorPanel } from './ColorPanel';
import { CropOverlay } from './CropOverlay';
import {
  ASPECT_RATIOS,
  type AspectPreset,
  computeCropForAspect,
  CropPanel,
} from './CropPanel';
import { ExportModal } from './ExportModal';
import { LightPanel } from './LightPanel';
import { PresetsPanel } from './PresetsPanel';

interface PhotoEditorProps {
  project: ProjectRecord;
  sourceImage: HTMLImageElement;
  initialCategory?: EditorCategory;
  onBack: () => void;
  onSaveProject: (updated: ProjectRecord, editedCanvas?: HTMLCanvasElement) => void;
}

const CATEGORIES: { id: EditorCategory; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'light', label: 'Light', icon: SunMedium },
  { id: 'color', label: 'Color', icon: SlidersHorizontal },
  { id: 'mixer', label: 'Mixer', icon: Palette },
  { id: 'presets', label: 'Presets', icon: Sparkles },
  { id: 'crop', label: 'Crop', icon: CropIcon },
];

export const PhotoEditor: React.FC<PhotoEditorProps> = ({
  project,
  sourceImage,
  initialCategory = 'light',
  onBack,
  onSaveProject,
}) => {
  const [activeCategory, setActiveCategory] = useState<EditorCategory>(initialCategory);
  const [adjustments, setAdjustments] = useState<EditorAdjustments>(() =>
    cloneAdjustments(project.adjustments)
  );
  const [history, setHistory] = useState<EditorAdjustments[]>(() => [
    cloneAdjustments(project.adjustments),
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  // Compare states
  const [isHoldOriginal, setIsHoldOriginal] = useState(false);
  const [isToggleOriginal, setIsToggleOriginal] = useState(false);
  const [isSplitCompare, setIsSplitCompare] = useState(false);
  const [splitPosition, setSplitPosition] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);

  // Mobile drawer collapse
  const [mobilePanelOpen, setMobilePanelOpen] = useState(true);

  // Crop draft state
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>('free');
  const [draftCrop, setDraftCrop] = useState<CropRect>(project.adjustments.transform.crop);

  // Export modal
  const [showExport, setShowExport] = useState(false);

  // Canvas & WebGL processors
  const editedCanvasRef = useRef<HTMLCanvasElement>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const editedProcessorRef = useRef<WebGLImageProcessor | null>(null);
  const originalProcessorRef = useRef<WebGLImageProcessor | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [canvasDisplaySize, setCanvasDisplaySize] = useState({ width: 0, height: 0 });
  const [isProcessing, setIsProcessing] = useState(true);

  const adjustmentsRef = useRef(adjustments);
  adjustmentsRef.current = adjustments;

  // Initialize WebGL2 processors & upload optimized preview texture
  useEffect(() => {
    const editedCanvas = editedCanvasRef.current;
    const originalCanvas = originalCanvasRef.current;
    if (!editedCanvas || !originalCanvas) return;

    setIsProcessing(true);
    const previewMax = window.innerWidth < 768 ? 1440 : 2048;
    const scaled = createScaledCanvas(
      sourceImage,
      sourceImage.naturalWidth,
      sourceImage.naturalHeight,
      previewMax
    );

    const editedProc = new WebGLImageProcessor(editedCanvas);
    const origProc = new WebGLImageProcessor(originalCanvas);
    editedProc.setSource(scaled.canvas, scaled.width, scaled.height);
    origProc.setSource(scaled.canvas, scaled.width, scaled.height);

    editedProcessorRef.current = editedProc;
    originalProcessorRef.current = origProc;
    setIsProcessing(false);

    return () => {
      editedProc.dispose();
      origProc.dispose();
      editedProcessorRef.current = null;
      originalProcessorRef.current = null;
    };
  }, [sourceImage]);

  // Render frame whenever adjustments or compare mode changes
  useEffect(() => {
    const editedProc = editedProcessorRef.current;
    const origProc = originalProcessorRef.current;
    if (!editedProc || !origProc) return;

    const ignoreCrop = activeCategory === 'crop';
    const showBypass = isHoldOriginal || isToggleOriginal;

    editedProc.render(adjustments, { bypass: showBypass, ignoreCrop });
    if (isSplitCompare) {
      origProc.render(adjustments, { bypass: true, ignoreCrop });
    }
  }, [adjustments, activeCategory, isHoldOriginal, isToggleOriginal, isSplitCompare]);

  // Measure rendered canvas display box for CropOverlay & SplitDivider
  useEffect(() => {
    const updateSize = () => {
      const canvas = editedCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      setCanvasDisplaySize({ width: rect.width, height: rect.height });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (editedCanvasRef.current) observer.observe(editedCanvasRef.current);
    if (stageRef.current) observer.observe(stageRef.current);
    window.addEventListener('resize', updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [adjustments.transform, activeCategory, mobilePanelOpen]);

  // Sync draftCrop when entering Crop tab
  useEffect(() => {
    if (activeCategory === 'crop') {
      setDraftCrop(adjustments.transform.crop);
      setIsSplitCompare(false);
    }
  }, [activeCategory, adjustments.transform.crop]);

  // Commit state to history & persist to IndexedDB
  const commitState = useCallback(
    (nextState?: EditorAdjustments) => {
      const snapshot = cloneAdjustments(nextState ?? adjustmentsRef.current);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const updated = [...sliced, snapshot].slice(-40);
        setHistoryIndex(updated.length - 1);
        return updated;
      });

      onSaveProject(
        {
          ...project,
          updatedAt: Date.now(),
          adjustments: snapshot,
        },
        editedCanvasRef.current ?? undefined
      );
    },
    [historyIndex, onSaveProject, project]
  );

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleUndo = useCallback(() => {
    if (!canUndo) return;
    const nextIdx = historyIndex - 1;
    const target = cloneAdjustments(history[nextIdx]);
    setHistoryIndex(nextIdx);
    setAdjustments(target);
    onSaveProject(
      { ...project, updatedAt: Date.now(), adjustments: target },
      editedCanvasRef.current ?? undefined
    );
  }, [canUndo, history, historyIndex, onSaveProject, project]);

  const handleRedo = useCallback(() => {
    if (!canRedo) return;
    const nextIdx = historyIndex + 1;
    const target = cloneAdjustments(history[nextIdx]);
    setHistoryIndex(nextIdx);
    setAdjustments(target);
    onSaveProject(
      { ...project, updatedAt: Date.now(), adjustments: target },
      editedCanvasRef.current ?? undefined
    );
  }, [canRedo, history, historyIndex, onSaveProject, project]);

  // Keyboard shortcuts for Undo/Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Light handlers
  const handleLightChange = (key: keyof LightAdjustments, value: number) => {
    setAdjustments((prev) => ({
      ...prev,
      light: { ...prev.light, [key]: value },
    }));
  };

  const handleResetLightKey = (key: keyof LightAdjustments) => {
    const next = cloneAdjustments(adjustments);
    next.light[key] = 0;
    setAdjustments(next);
    commitState(next);
  };

  const handleResetAllLight = () => {
    const next = cloneAdjustments(adjustments);
    next.light = createDefaultAdjustments().light;
    setAdjustments(next);
    commitState(next);
  };

  // Color handlers
  const handleColorChange = (key: keyof ColorAdjustments, value: number) => {
    setAdjustments((prev) => ({
      ...prev,
      color: { ...prev.color, [key]: value },
    }));
  };

  const handleResetColorKey = (key: keyof ColorAdjustments) => {
    const next = cloneAdjustments(adjustments);
    next.color[key] = 0;
    setAdjustments(next);
    commitState(next);
  };

  const handleResetAllColor = () => {
    const next = cloneAdjustments(adjustments);
    next.color = createDefaultAdjustments().color;
    setAdjustments(next);
    commitState(next);
  };

  // Color Mixer handlers
  const handleMixerChange = (
    band: ColorBandId,
    key: keyof ColorBandAdjustment,
    value: number
  ) => {
    setAdjustments((prev) => ({
      ...prev,
      mixer: {
        ...prev.mixer,
        [band]: { ...prev.mixer[band], [key]: value },
      },
    }));
  };

  const handleResetMixerBand = (band: ColorBandId) => {
    const next = cloneAdjustments(adjustments);
    next.mixer[band] = { hue: 0, saturation: 0, luminance: 0 };
    setAdjustments(next);
    commitState(next);
  };

  const handleResetAllMixer = () => {
    const next = cloneAdjustments(adjustments);
    next.mixer = createDefaultMixer();
    setAdjustments(next);
    commitState(next);
  };

  // Preset handlers
  const handleSelectPreset = (presetId: string) => {
    const next = applyPreset(presetId, adjustments.transform);
    setAdjustments(next);
    commitState(next);
  };

  const handleResetLook = () => {
    const next = createDefaultAdjustments();
    next.transform = cloneAdjustments(adjustments).transform;
    setAdjustments(next);
    commitState(next);
  };

  // Global Reset
  const handleResetEverything = () => {
    const next = createDefaultAdjustments();
    setDraftCrop(next.transform.crop);
    setAspectPreset('free');
    setAdjustments(next);
    commitState(next);
  };

  // Crop & Transform handlers
  const uncroppedRotatedDims = useMemo(() => {
    return getTransformedDimensions(sourceImage.naturalWidth, sourceImage.naturalHeight, {
      ...adjustments.transform,
      crop: { x: 0, y: 0, width: 1, height: 1 },
    });
  }, [sourceImage, adjustments.transform]);

  const uncroppedAspect = uncroppedRotatedDims.width / Math.max(1, uncroppedRotatedDims.height);

  const handleSelectAspect = (preset: AspectPreset) => {
    setAspectPreset(preset);
    const found = ASPECT_RATIOS.find((a) => a.id === preset);
    if (found?.ratio) {
      setDraftCrop(computeCropForAspect(found.ratio, uncroppedAspect));
    }
  };

  const handleRotate = (delta: 90 | -90) => {
    const next = cloneAdjustments(adjustments);
    next.transform.rotation = (((next.transform.rotation + delta) % 360 + 360) % 360) as
      | 0
      | 90
      | 180
      | 270;
    setAdjustments(next);
    commitState(next);
  };

  const handleFlip = (axis: 'h' | 'v') => {
    const next = cloneAdjustments(adjustments);
    if (axis === 'h') next.transform.flipH = !next.transform.flipH;
    else next.transform.flipV = !next.transform.flipV;
    setAdjustments(next);
    commitState(next);
  };

  const handleApplyCrop = () => {
    const next = cloneAdjustments(adjustments);
    next.transform.crop = { ...draftCrop };
    setAdjustments(next);
    commitState(next);
    setActiveCategory('light');
  };

  const handleResetCrop = () => {
    const full: CropRect = { x: 0, y: 0, width: 1, height: 1 };
    setAspectPreset('free');
    setDraftCrop(full);
    const next = cloneAdjustments(adjustments);
    next.transform = { rotation: 0, flipH: false, flipV: false, crop: full };
    setAdjustments(next);
    commitState(next);
  };

  const outputDims = getTransformedDimensions(
    sourceImage.naturalWidth,
    sourceImage.naturalHeight,
    adjustments.transform
  );

  const activeAspectObj = ASPECT_RATIOS.find((a) => a.id === aspectPreset);

  const renderPanelContent = () => {
    switch (activeCategory) {
      case 'light':
        return (
          <LightPanel
            light={adjustments.light}
            onChange={handleLightChange}
            onCommit={() => commitState()}
            onResetKey={handleResetLightKey}
            onResetAll={handleResetAllLight}
          />
        );
      case 'color':
        return (
          <ColorPanel
            color={adjustments.color}
            onChange={handleColorChange}
            onCommit={() => commitState()}
            onResetKey={handleResetColorKey}
            onResetAll={handleResetAllColor}
          />
        );
      case 'mixer':
        return (
          <ColorMixerPanel
            mixer={adjustments.mixer}
            onChange={handleMixerChange}
            onCommit={() => commitState()}
            onResetBand={handleResetMixerBand}
            onResetAll={handleResetAllMixer}
          />
        );
      case 'presets':
        return (
          <PresetsPanel
            sourceImage={sourceImage}
            activePresetId={adjustments.activePresetId}
            onSelectPreset={handleSelectPreset}
            onResetLook={handleResetLook}
          />
        );
      case 'crop':
        return (
          <CropPanel
            aspect={aspectPreset}
            draftCrop={draftCrop}
            transform={adjustments.transform}
            imageAspect={uncroppedAspect}
            onSelectAspect={handleSelectAspect}
            onRotateLeft={() => handleRotate(-90)}
            onRotateRight={() => handleRotate(90)}
            onFlipH={() => handleFlip('h')}
            onFlipV={() => handleFlip('v')}
            onApplyCrop={handleApplyCrop}
            onResetCrop={handleResetCrop}
          />
        );
    }
  };

  return (
    <div className="h-[100dvh] w-full bg-[#0b0c0f] text-zinc-100 flex flex-col overflow-hidden select-none">
      {/* Top Studio Bar */}
      <header className="h-14 shrink-0 px-3 sm:px-5 bg-[#12141a]/95 border-b border-white/[0.07] flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-zinc-200 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Studio</span>
          </button>

          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-medium text-zinc-100 truncate max-w-[120px] sm:max-w-[220px]">
              {project.name}
            </div>
            <div className="hidden sm:block text-[10px] font-mono text-zinc-500">
              {outputDims.width} × {outputDims.height} px
            </div>
          </div>
        </div>

        {/* Center Undo / Redo / Compare */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] disabled:opacity-30 disabled:pointer-events-none text-zinc-200 transition cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            aria-label="Redo"
            className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] disabled:opacity-30 disabled:pointer-events-none text-zinc-200 transition cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-white/10 mx-1" />

          {/* Hold to view original */}
          <button
            type="button"
            onPointerDown={() => setIsHoldOriginal(true)}
            onPointerUp={() => setIsHoldOriginal(false)}
            onPointerLeave={() => setIsHoldOriginal(false)}
            onPointerCancel={() => setIsHoldOriginal(false)}
            title="Hold to view original"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
              isHoldOriginal
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-white/[0.04] border-white/[0.07] text-zinc-300 hover:bg-white/[0.09]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Hold Original</span>
          </button>

          {/* Toggle Original */}
          <button
            type="button"
            onClick={() => {
              setIsSplitCompare(false);
              setIsToggleOriginal((v) => !v);
            }}
            title="Toggle Before / After"
            className={`hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
              isToggleOriginal
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-white/[0.04] border-white/[0.07] text-zinc-300 hover:bg-white/[0.09]'
            }`}
          >
            <span>{isToggleOriginal ? 'Original' : 'Before/After'}</span>
          </button>

          {/* Desktop Split Slider */}
          {activeCategory !== 'crop' && (
            <button
              type="button"
              onClick={() => {
                setIsToggleOriginal(false);
                setIsSplitCompare((v) => !v);
              }}
              title="Split Comparison Slider"
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                isSplitCompare
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-white/[0.04] border-white/[0.07] text-zinc-300 hover:bg-white/[0.09]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>Split</span>
            </button>
          )}
        </div>

        {/* Right Reset & Export */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleResetEverything}
            title="Reset All Adjustments"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-zinc-300 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 hover:brightness-110 text-white text-xs font-semibold shadow-lg shadow-cyan-500/20 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Center Canvas Stage */}
        <div
          ref={stageRef}
          className="relative flex-1 min-h-0 flex items-center justify-center p-3 sm:p-6 bg-[#090a0d] overflow-hidden"
          onPointerMove={(e) => {
            if (!isDraggingSplit || !editedCanvasRef.current) return;
            const rect = editedCanvasRef.current.getBoundingClientRect();
            const pct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
            setSplitPosition(Math.max(2, Math.min(98, pct)));
          }}
          onPointerUp={() => setIsDraggingSplit(false)}
          onPointerCancel={() => setIsDraggingSplit(false)}
        >
          {isProcessing && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="px-4 py-2 rounded-xl bg-zinc-900 border border-white/10 text-xs text-zinc-200">
                Initializing WebGL2 Studio...
              </div>
            </div>
          )}

          {/* Status Pill when viewing Original */}
          {(isHoldOriginal || isToggleOriginal) && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-amber-500/90 text-zinc-950 text-[11px] font-bold tracking-wider uppercase shadow-lg">
              Original Photo
            </div>
          )}

          <div
            className="relative flex items-center justify-center max-w-full max-h-full"
            onPointerDown={() => {
              if (activeCategory !== 'crop' && !isSplitCompare) {
                setIsHoldOriginal(true);
              }
            }}
            onPointerUp={() => setIsHoldOriginal(false)}
            onPointerLeave={() => setIsHoldOriginal(false)}
          >
            <canvas
              ref={editedCanvasRef}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-2xl shadow-black/80"
              style={{
                maxHeight: 'calc(100dvh - 180px)',
              }}
            />

            {/* Split Compare Overlay Canvas (Original on left) */}
            <canvas
              ref={originalCanvasRef}
              className={`pointer-events-none absolute inset-0 w-full h-full object-contain rounded-lg ${
                isSplitCompare ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                clipPath: `inset(0 ${100 - splitPosition}% 0 0)`,
              }}
            />

            {isSplitCompare && (
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setIsDraggingSplit(true);
                }}
                className="absolute top-0 bottom-0 z-20 w-8 -ml-4 flex items-center justify-center cursor-ew-resize touch-none"
                style={{ left: `${splitPosition}%` }}
              >
                <div className="w-0.5 h-full bg-white shadow-[0_0_8px_rgba(0,0,0,0.9)]" />
                <div className="absolute w-7 h-7 rounded-full bg-white text-zinc-950 shadow-xl flex items-center justify-center text-[10px] font-bold">
                  ↔
                </div>
                <span className="absolute top-2 right-6 px-2 py-0.5 rounded bg-black/70 text-[10px] font-medium text-zinc-200 pointer-events-none">
                  Before
                </span>
                <span className="absolute top-2 left-6 px-2 py-0.5 rounded bg-black/70 text-[10px] font-medium text-cyan-300 pointer-events-none">
                  After
                </span>
              </div>
            )}

            {/* Interactive Crop Overlay */}
            {activeCategory === 'crop' && canvasDisplaySize.width > 0 && (
              <CropOverlay
                crop={draftCrop}
                aspectRatio={activeAspectObj?.ratio ?? null}
                containerWidth={canvasDisplaySize.width}
                containerHeight={canvasDisplaySize.height}
                onChange={setDraftCrop}
              />
            )}
          </div>
        </div>

        {/* Desktop Right-Side Inspector Panel */}
        <aside className="hidden lg:flex w-[340px] shrink-0 flex-col bg-[#14161c] border-l border-white/[0.07]">
          <div className="grid grid-cols-5 border-b border-white/[0.07] p-1.5 gap-1">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-medium transition cursor-pointer ${
                    active
                      ? 'bg-white/[0.1] text-white shadow-inner'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-cyan-400' : ''}`} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-5">{renderPanelContent()}</div>
        </aside>
      </div>

      {/* Desktop Bottom Toolbar */}
      <footer className="hidden lg:flex h-11 shrink-0 px-5 bg-[#12141a] border-t border-white/[0.07] items-center justify-between text-xs text-zinc-400">
        <div className="flex items-center gap-4">
          <span>Hold photo to preview original</span>
          <span className="text-zinc-600">•</span>
          <span>Double-click any slider to reset</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>WebGL2 GPU Pipeline • On-Device</span>
        </div>
      </footer>

      {/* Mobile Bottom Controls Sheet + Category Bar */}
      <div className="lg:hidden shrink-0 bg-[#14161c] border-t border-white/[0.08] z-20">
        {mobilePanelOpen && (
          <div className="max-h-[36dvh] overflow-y-auto px-4 pt-3 pb-4 border-b border-white/[0.06]">
            {renderPanelContent()}
          </div>
        )}

        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="flex-1 grid grid-cols-5 gap-1">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    if (activeCategory === cat.id) {
                      setMobilePanelOpen((o) => !o);
                    } else {
                      setActiveCategory(cat.id);
                      setMobilePanelOpen(true);
                    }
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-medium transition ${
                    active ? 'bg-white/[0.1] text-white' : 'text-zinc-400'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-cyan-400' : ''}`} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setMobilePanelOpen((o) => !o)}
            aria-label={mobilePanelOpen ? 'Collapse controls' : 'Expand controls'}
            className="ml-1 p-2 rounded-xl text-zinc-400 hover:text-white"
          >
            {mobilePanelOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {showExport && (
        <ExportModal
          projectName={project.name}
          sourceImage={sourceImage}
          adjustments={adjustments}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
};
