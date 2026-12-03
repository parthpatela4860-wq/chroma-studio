import {
  COLOR_BANDS,
  createDefaultAdjustments,
  type EditorAdjustments,
  type PresetDefinition,
  type TransformState,
} from '../types/editor';

export const PRESETS: PresetDefinition[] = [
  {
    id: 'natural',
    name: 'Natural',
    description: 'Balanced clarity with subtle tonal depth',
    badgeColor: '#94a3b8',
    light: { exposure: 4, contrast: 8, highlights: -10, shadows: 12, whites: 5, blacks: -4 },
    color: { vibrance: 12, saturation: 4 },
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    description: 'Teal shadows, warm highlights, filmic contrast',
    badgeColor: '#0ea5e9',
    light: { exposure: -4, contrast: 22, highlights: -24, shadows: 14, whites: -8, blacks: -18 },
    color: { temperature: 6, tint: -4, vibrance: 10, saturation: -8 },
    mixer: {
      red: { hue: 8, saturation: 10, luminance: -4 },
      orange: { hue: -4, saturation: 14, luminance: 6 },
      aqua: { hue: 12, saturation: 18, luminance: -8 },
      blue: { hue: -14, saturation: 16, luminance: -12 },
      green: { hue: 18, saturation: -24, luminance: -8 },
    },
  },
  {
    id: 'moody-dark',
    name: 'Moody Dark',
    description: 'Deep crushed blacks and muted dramatic tones',
    badgeColor: '#6366f1',
    light: { exposure: -16, contrast: 26, highlights: -32, shadows: -12, whites: -18, blacks: -34 },
    color: { temperature: -8, vibrance: -14, saturation: -22 },
    mixer: {
      green: { saturation: -42, luminance: -18 },
      yellow: { saturation: -30, luminance: -10 },
      blue: { saturation: 10, luminance: -18 },
    },
  },
  {
    id: 'warm-sunset',
    name: 'Warm Sunset',
    description: 'Golden hour warmth with glowing highlights',
    badgeColor: '#f97316',
    light: { exposure: 6, contrast: 12, highlights: -18, shadows: 16, whites: 10, blacks: -6 },
    color: { temperature: 32, tint: 8, vibrance: 22, saturation: 10 },
    mixer: {
      red: { hue: 10, saturation: 18, luminance: 6 },
      orange: { hue: -6, saturation: 24, luminance: 12 },
      yellow: { hue: -12, saturation: 20, luminance: 10 },
      blue: { hue: -10, saturation: -14, luminance: -6 },
    },
  },
  {
    id: 'cool-blue',
    name: 'Cool Blue',
    description: 'Crisp arctic tones and clean highlights',
    badgeColor: '#3b82f6',
    light: { exposure: 2, contrast: 14, highlights: -8, shadows: 8, whites: 12, blacks: -10 },
    color: { temperature: -30, tint: -6, vibrance: 14, saturation: -4 },
    mixer: {
      aqua: { hue: 8, saturation: 22, luminance: 8 },
      blue: { hue: 4, saturation: 24, luminance: -4 },
      orange: { saturation: -16, luminance: 4 },
    },
  },
  {
    id: 'green-nature',
    name: 'Green Nature',
    description: 'Lush foliage with vibrant emerald and sky',
    badgeColor: '#22c55e',
    light: { exposure: 4, contrast: 10, highlights: -14, shadows: 18, whites: 6, blacks: -8 },
    color: { temperature: -4, tint: -8, vibrance: 24, saturation: 8 },
    mixer: {
      yellow: { hue: 14, saturation: 12, luminance: 6 },
      green: { hue: 8, saturation: 32, luminance: 10 },
      aqua: { hue: -6, saturation: 16, luminance: 4 },
      blue: { saturation: 14, luminance: -6 },
    },
  },
  {
    id: 'vintage',
    name: 'Vintage',
    description: 'Faded matte blacks with nostalgic film warmth',
    badgeColor: '#eab308',
    light: { exposure: 4, contrast: -12, highlights: -22, shadows: 20, whites: -16, blacks: 26 },
    color: { temperature: 16, tint: 6, vibrance: -10, saturation: -18 },
    mixer: {
      red: { hue: 10, saturation: -12, luminance: 4 },
      yellow: { hue: -10, saturation: 14, luminance: 8 },
      green: { hue: -14, saturation: -26, luminance: -6 },
      blue: { hue: -18, saturation: -24, luminance: 8 },
    },
  },
  {
    id: 'soft-portrait',
    name: 'Soft Portrait',
    description: 'Gentle contrast and flattering natural skin tones',
    badgeColor: '#ec4899',
    light: { exposure: 8, contrast: -8, highlights: -20, shadows: 24, whites: -6, blacks: 8 },
    color: { temperature: 8, tint: 4, vibrance: 12, saturation: -6 },
    mixer: {
      red: { hue: 6, saturation: -8, luminance: 8 },
      orange: { hue: 4, saturation: -6, luminance: 14 },
      yellow: { saturation: -14, luminance: 6 },
    },
  },
  {
    id: 'black-and-white',
    name: 'Black & White',
    description: 'High-contrast monochrome with deep tonal range',
    badgeColor: '#e2e8f0',
    light: { exposure: 2, contrast: 32, highlights: -12, shadows: 8, whites: 16, blacks: -22 },
    color: { vibrance: 0, saturation: -100 },
  },
  {
    id: 'vivid',
    name: 'Vivid',
    description: 'Punchy contrast and rich, luminous color',
    badgeColor: '#a855f7',
    light: { exposure: 6, contrast: 20, highlights: -14, shadows: 14, whites: 12, blacks: -14 },
    color: { vibrance: 36, saturation: 18 },
    mixer: {
      red: { saturation: 14 },
      green: { saturation: 16, luminance: 4 },
      blue: { saturation: 18, luminance: -4 },
    },
  },
];

export function applyPreset(
  presetId: string,
  currentTransform: TransformState
): EditorAdjustments {
  const preset = PRESETS.find((p) => p.id === presetId);
  const next = createDefaultAdjustments();
  next.transform = structuredClone(currentTransform);
  if (!preset) return next;

  next.activePresetId = preset.id;
  Object.assign(next.light, preset.light);
  Object.assign(next.color, preset.color);

  if (preset.mixer) {
    for (const band of COLOR_BANDS) {
      const override = preset.mixer[band.id];
      if (override) {
        Object.assign(next.mixer[band.id], override);
      }
    }
  }

  return next;
}
