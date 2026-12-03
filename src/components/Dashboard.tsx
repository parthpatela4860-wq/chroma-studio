import React, { useRef, useState } from 'react';
import {
  Download,
  FolderOpen,
  ImagePlus,
  Pencil,
  ShieldCheck,
  Sliders,
  Sparkles,
  SunMedium,
  Trash2,
  Upload,
  WifiOff,
  Crop,
  Palette,
  Check,
  X,
} from 'lucide-react';
import { ChromaLogo } from './ChromaLogo';
import { PRESETS } from '../data/presets';
import type { EditorCategory, ProjectRecord } from '../types/editor';
import { SAMPLE_PHOTOS, type SamplePhotoSpec } from '../utils/sampleImages';

interface DashboardProps {
  projects: ProjectRecord[];
  isOnline: boolean;
  canInstall: boolean;
  onInstallApp: () => void;
  onUploadFile: (file: File, initialCategory?: EditorCategory, initialPresetId?: string) => void;
  onOpenSample: (sample: SamplePhotoSpec, initialCategory?: EditorCategory, initialPresetId?: string) => void;
  onOpenProject: (project: ProjectRecord) => void;
  onRenameProject: (id: string, newName: string) => void;
  onDeleteProject: (id: string) => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const Dashboard: React.FC<DashboardProps> = ({
  projects,
  isOnline,
  canInstall,
  onInstallApp,
  onUploadFile,
  onOpenSample,
  onOpenProject,
  onRenameProject,
  onDeleteProject,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pendingCategory, setPendingCategory] = useState<EditorCategory | undefined>(undefined);
  const [pendingPreset, setPendingPreset] = useState<string | undefined>(undefined);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const triggerFilePicker = (category?: EditorCategory, presetId?: string) => {
    setPendingCategory(category);
    setPendingPreset(presetId);
    setUploadError(null);
    fileInputRef.current?.click();
  };

  const handleFileSelected = (file: File | undefined | null) => {
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setUploadError('Please select a JPG, JPEG, PNG, or WebP image.');
      return;
    }
    setUploadError(null);
    onUploadFile(file, pendingCategory, pendingPreset);
    setPendingCategory(undefined);
    setPendingPreset(undefined);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelected(file);
  };

  const startRename = (project: ProjectRecord, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(project.id);
    setEditingName(project.name);
  };

  const commitRename = (id: string, e?: React.FormEvent | React.MouseEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    if (editingName.trim()) {
      onRenameProject(id, editingName.trim());
    }
    setEditingId(null);
  };

  const formatDate = (ts: number) => {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  };

  return (
    <div className="min-h-screen bg-[#0e0f12] text-zinc-100 flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={(e) => {
          handleFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#0e0f12]/80 border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <ChromaLogo size={32} showText showTagline />

          <div className="flex items-center gap-2 sm:gap-3">
            <div
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.07] text-xs text-zinc-300"
              title="All photo processing happens locally on your device. No internet required."
            >
              {isOnline ? (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{isOnline ? 'On-Device • Offline Ready' : 'Offline Mode Active'}</span>
            </div>

            {canInstall && (
              <button
                onClick={onInstallApp}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-medium text-zinc-100 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            <button
              onClick={() => triggerFilePicker()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 hover:brightness-110 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-cyan-500/20 transition cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>New Project</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-10">
        {/* Hero & Upload Dropzone */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`lg:col-span-8 relative overflow-hidden rounded-3xl border transition-all duration-200 p-6 sm:p-10 flex flex-col justify-between min-h-[260px] ${
              isDragging
                ? 'border-cyan-400 bg-cyan-500/10 scale-[1.01]'
                : 'border-white/[0.08] bg-gradient-to-br from-[#161922] via-[#12141a] to-[#0f1116]'
            }`}
          >
            {/* Subtle ambient studio glow */}
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-gradient-to-br from-cyan-500/15 via-violet-500/10 to-rose-500/15 blur-3xl" />

            <div className="relative z-10 max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[11px] font-medium tracking-wider uppercase text-zinc-300 mb-4">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Non-Destructive WebGL2 Studio
              </div>
              <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white">
                Precision color grading,{' '}
                <span className="bg-gradient-to-r from-rose-400 via-amber-300 to-cyan-400 bg-clip-text text-transparent">
                  right in your browser.
                </span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-zinc-400 leading-relaxed">
                Import JPG, PNG, or WebP photos from your device. Sculpt light, master 8-band HSL color
                channels, and export full-resolution edits — 100% private and offline-capable.
              </p>
            </div>

            <div className="relative z-10 mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => triggerFilePicker()}
                className="flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-white text-zinc-950 hover:bg-zinc-200 text-sm font-semibold shadow-xl shadow-black/40 transition cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Upload Photo</span>
              </button>

              <span className="text-xs text-zinc-400 px-2">
                or drag &amp; drop an image anywhere here
              </span>
            </div>

            {uploadError && (
              <p className="relative z-10 mt-3 text-xs text-rose-400 font-medium">{uploadError}</p>
            )}
          </div>

          {/* Quick Editing & Studio Samples */}
          <div className="lg:col-span-4 rounded-3xl border border-white/[0.08] bg-[#14161c] p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                Quick Editing
              </h2>
              <p className="text-xs text-zinc-500 mt-1">
                Pick a photo and jump straight to a studio tool
              </p>

              <div className="grid grid-cols-2 gap-2.5 mt-4">
                <button
                  onClick={() => triggerFilePicker('mixer')}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-left transition cursor-pointer"
                >
                  <Palette className="w-4 h-4 text-rose-400 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-zinc-100">Color Mixer</div>
                    <div className="text-[10px] text-zinc-500">8-band HSL</div>
                  </div>
                </button>
                <button
                  onClick={() => triggerFilePicker('light')}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-left transition cursor-pointer"
                >
                  <SunMedium className="w-4 h-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-zinc-100">Light Lab</div>
                    <div className="text-[10px] text-zinc-500">Blacks &amp; Tone</div>
                  </div>
                </button>
                <button
                  onClick={() => triggerFilePicker('presets')}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-left transition cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-zinc-100">Presets</div>
                    <div className="text-[10px] text-zinc-500">10 Studio Looks</div>
                  </div>
                </button>
                <button
                  onClick={() => triggerFilePicker('crop')}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-left transition cursor-pointer"
                >
                  <Crop className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-zinc-100">Crop &amp; Flip</div>
                    <div className="text-[10px] text-zinc-500">Aspect Ratios</div>
                  </div>
                </button>
              </div>
            </div>

            <div className="border-t border-white/[0.06] pt-4">
              <div className="text-xs font-medium text-zinc-300 mb-2.5">
                Try a Studio Sample
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SAMPLE_PHOTOS.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => onOpenSample(sample)}
                    className="px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.07] text-left transition cursor-pointer"
                  >
                    <div className="text-xs font-medium text-zinc-200 truncate">{sample.name}</div>
                    <div className="text-[10px] text-zinc-500 truncate">{sample.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Recent Projects */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-cyan-400" />
              <h2 className="text-base sm:text-lg font-semibold text-zinc-100">Recent Projects</h2>
              <span className="text-xs text-zinc-500 ml-1">({projects.length})</span>
            </div>
          </div>

          {projects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.08] bg-[#12141a]/60 p-8 text-center">
              <p className="text-sm text-zinc-400">
                No saved projects yet. Upload a photo or open a studio sample to start editing — your
                work is saved automatically on this device.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {projects.map((project) => (
                <div
                  key={project.id}
                  onClick={() => onOpenProject(project)}
                  className="group rounded-2xl border border-white/[0.07] bg-[#14161c] hover:border-white/20 overflow-hidden transition cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-zinc-900 overflow-hidden">
                    <img
                      src={project.thumbnailDataUrl}
                      alt={project.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-60" />
                    <div className="absolute bottom-2 left-2.5 text-[10px] font-mono text-zinc-300 bg-black/50 backdrop-blur-md px-2 py-0.5 rounded-md">
                      {project.width} × {project.height}
                    </div>
                  </div>

                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {editingId === project.id ? (
                        <form
                          onSubmit={(e) => commitRename(project.id, e)}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1"
                        >
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            autoFocus
                            className="w-full bg-zinc-900 border border-cyan-500/60 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="p-1 text-emerald-400 hover:bg-white/10 rounded"
                            aria-label="Save name"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingId(null);
                            }}
                            className="p-1 text-zinc-400 hover:bg-white/10 rounded"
                            aria-label="Cancel rename"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="text-sm font-medium text-zinc-100 truncate">
                            {project.name}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            {formatDate(project.updatedAt)}
                          </div>
                        </>
                      )}
                    </div>

                    {editingId !== project.id && (
                      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                        <button
                          onClick={(e) => startRename(project, e)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
                          title="Rename project"
                          aria-label="Rename project"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteProject(project.id);
                          }}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                          title="Delete project"
                          aria-label="Delete project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Preset Collection */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <h2 className="text-base sm:text-lg font-semibold text-zinc-100">
                Preset Collection
              </h2>
            </div>
            <span className="text-xs text-zinc-500">Click any look to edit a photo with it</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => triggerFilePicker('presets', preset.id)}
                className="group p-3.5 rounded-2xl border border-white/[0.07] bg-[#14161c] hover:bg-[#191c24] hover:border-white/20 text-left transition cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="w-3 h-3 rounded-full shadow-sm"
                    style={{ backgroundColor: preset.badgeColor }}
                  />
                  <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300 transition">
                    Apply →
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-medium text-zinc-100">{preset.name}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2">
                  {preset.description}
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
