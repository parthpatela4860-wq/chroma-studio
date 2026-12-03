export type ColorBandId =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'aqua'
  | 'blue'
  | 'purple'
  | 'magenta';

export interface ColorBandAdjustment {
  hue: number; // -100 to 100
  saturation: number; // -100 to 100
  luminance: number; // -100 to 100
}

export type ColorMixerState = Record<ColorBandId, ColorBandAdjustment>;

export interface LightAdjustments {
  exposure: number; // -100 to 100
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  highlights: number; // -100 to 100
  shadows: number; // -100 to 100
  whites: number; // -100 to 100
  blacks: number; // -100 to 100
}

export interface ColorAdjustments {
  temperature: number; // -100 to 100
  tint: number; // -100 to 100
  vibrance: number; // -100 to 100
  saturation: number; // -100 to 100
}

export interface CropRect {
  x: number; // 0 to 1
  y: number; // 0 to 1
  width: number; // 0 to 1
  height: number; // 0 to 1
}

export interface TransformState {
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  crop: CropRect;
}

export interface EditorAdjustments {
  light: LightAdjustments;
  color: ColorAdjustments;
  mixer: ColorMixerState;
  transform: TransformState;
  activePresetId: string | null;
}

export interface PresetDefinition {
  id: string;
  name: string;
  description: string;
  badgeColor: string;
  light: Partial<LightAdjustments>;
  color: Partial<ColorAdjustments>;
  mixer?: Partial<Record<ColorBandId, Partial<ColorBandAdjustment>>>;
}

export type EditorCategory = 'light' | 'color' | 'mixer' | 'presets' | 'crop';

export type CompareMode = 'off' | 'toggle' | 'slider' | 'hold';

export type ExportFormat = 'image/jpeg' | 'image/png' | 'image/webp';

export interface ProjectRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  width: number;
  height: number;
  mimeType: string;
  imageBlob: Blob;
  thumbnailDataUrl: string;
  adjustments: EditorAdjustments;
}

export const COLOR_BANDS: {
  id: ColorBandId;
  label: string;
  hex: string;
  centerHue: number;
  radius: number;
}[] = [
  { id: 'red', label: 'Red', hex: '#ef4444', centerHue: 0, radius: 34 },
  { id: 'orange', label: 'Orange', hex: '#f97316', centerHue: 30, radius: 32 },
  { id: 'yellow', label: 'Yellow', hex: '#eab308', centerHue: 60, radius: 36 },
  { id: 'green', label: 'Green', hex: '#22c55e', centerHue: 120, radius: 52 },
  { id: 'aqua', label: 'Aqua', hex: '#06b6d4', centerHue: 180, radius: 46 },
  { id: 'blue', label: 'Blue', hex: '#3b82f6', centerHue: 240, radius: 42 },
  { id: 'purple', label: 'Purple', hex: '#a855f7', centerHue: 278, radius: 38 },
  { id: 'magenta', label: 'Magenta', hex: '#ec4899', centerHue: 322, radius: 38 },
];

export function createDefaultMixer(): ColorMixerState {
  return {
    red: { hue: 0, saturation: 0, luminance: 0 },
    orange: { hue: 0, saturation: 0, luminance: 0 },
    yellow: { hue: 0, saturation: 0, luminance: 0 },
    green: { hue: 0, saturation: 0, luminance: 0 },
    aqua: { hue: 0, saturation: 0, luminance: 0 },
    blue: { hue: 0, saturation: 0, luminance: 0 },
    purple: { hue: 0, saturation: 0, luminance: 0 },
    magenta: { hue: 0, saturation: 0, luminance: 0 },
  };
}

export function createDefaultAdjustments(): EditorAdjustments {
  return {
    light: {
      exposure: 0,
      brightness: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      whites: 0,
      blacks: 0,
    },
    color: {
      temperature: 0,
      tint: 0,
      vibrance: 0,
      saturation: 0,
    },
    mixer: createDefaultMixer(),
    transform: {
      rotation: 0,
      flipH: false,
      flipV: false,
      crop: { x: 0, y: 0, width: 1, height: 1 },
    },
    activePresetId: null,
  };
}

export function cloneAdjustments(adj: EditorAdjustments): EditorAdjustments {
  return structuredClone(adj);
}
