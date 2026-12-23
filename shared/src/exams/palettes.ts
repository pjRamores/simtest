import type { ColorScale } from './types.js';

/**
 * Reusable Tailwind-style 50→900 color scales.
 *
 * Each exam theme references one of these for its primary / secondary
 * palette. Keeping them centralized avoids duplicating hex values across
 * exam definitions and guarantees consistent, accessible ramps.
 */

export const MAROON: ColorScale = {
    50: '#fdf2f5',
    100: '#fbe8ee',
    200: '#f4cfdc',
    300: '#e9a8bf',
    400: '#d97198',
    500: '#c44875',
    600: '#a62e5a',
    700: '#8b2049',
    800: '#751d3f',
    900: '#5f1a35'
};

export const FOREST: ColorScale = {
    50: '#f8fafc',
    100: '#e8f3ee',
    200: '#cde4d7',
    300: '#a7ceb6',
    400: '#74ae8c',
    500: '#4f916f',
    600: '#2e6f4f',
    700: '#265b41',
    800: '#1f4c36',
    900: '#183e2c'
};

export const BLUE: ColorScale = {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a'
};

export const SKY: ColorScale = {
    50: '#f0f9ff',
    100: '#e0f2fe',
    200: '#bae6fd',
    300: '#7dd3fc',
    400: '#38bdf8',
    500: '#0ea5e9',
    600: '#0284c7',
    700: '#0369a1',
    800: '#075985',
    900: '#0c4a6e'
};

export const VIOLET: ColorScale = {
    50: '#f5f3ff',
    100: '#ede9fe',
    200: '#ddd6fe',
    300: '#c4b5fd',
    400: '#a78bfa',
    500: '#8b5cf6',
    600: '#7c3aed',
    700: '#6d28d9',
    800: '#5b21b6',
    900: '#4c1d95'
};

export const FUCHSIA: ColorScale = {
    50: '#fdf4ff',
    100: '#fae8ff',
    200: '#f5d0fe',
    300: '#f0abfc',
    400: '#e879f9',
    500: '#d946ef',
    600: '#c026d3',
    700: '#a21caf',
    800: '#86198f',
    900: '#701a75'
};

export const EMERALD: ColorScale = {
    50: '#ecfdf5',
    100: '#d1fae5',
    200: '#a7f3d0',
    300: '#6ee7b7',
    400: '#34d399',
    500: '#10b981',
    600: '#059669',
    700: '#047857',
    800: '#065f46',
    900: '#064e3b'
};
export const TEAL: ColorScale = {
    50: '#f0fdfa',
    100: '#ccfbf1',
    200: '#99f6e4',
    300: '#5eead4',
    400: '#2dd4bf',
    500: '#14b8a6',
    600: '#0d9488',
    700: '#0f766e',
    800: '#115e59',
    900: '#134e4a',
};

export const CYAN: ColorScale = {
    50: '#ecffef',
    100: '#cffafe',
    200: '#a5f3fc',
    300: '#67e8f9',
    400: '#22d3ee',
    500: '#06b6d4',
    600: '#0891b2',
    700: '#0e7490',
    800: '#155e75',
    900: '#164e63',
};

export const INDIGO: ColorScale = {
    50: '#eef2ff',
    100: '#e0e7ff',
    200: '#c7d2fe',
    300: '#a5b4fc',
    400: '#818cf8',
    500: '#6366f1',
    600: '#4f46e5',
    700: '#4338ca',
    800: '#3730a3',
    900: '#312e81',
};

export const SLATE: ColorScale = {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
};

export const ORANGE: ColorScale = {
    50: '#fff7ed',
    100: '#ffedd5',
    200: '#fed7aa',
    300: '#fda74',
    400: '#fb923c',
    500: '#f97316',
    600: '#ea580c',
    700: '#c2410c',
    800: '#9a3412',
    900: '#7c2d12',
};

export const ROSE: ColorScale = {
    50: '#fff1f2',
    100: '#ffe4e6',
    200: '#fecdd3',
    300: '#fda4af',
    400: '#fb7185',
    500: '#f43f5e',
    600: '#e11d48',
    700: '#be123c',
    800: '#9f1239',
    900: '#881337',
};

export const PINK: ColorScale = {
    50: '#fdf2f8',
    100: '#fce7f3',
    200: '#fbcfe8',
    300: '#f9a8d4',
    400: '#f472b6',
    500: '#ec4899',
    600: '#db2777',
    700: '#be185d',
    800: '#9d174d',
    900: '#831843',
};

export const NAVY: ColorScale = {
    50: '#eef2fb',
    100: '#d9e2f5',
    200: '#b8c8ea',
    300: '#8ea6db',
    400: '#5f7dc7',
    500: '#3d5bb0',
    600: '#2f4894',
    700: '#283b78',
    800: '#233263',
    900: '#1e2a52',
};
export const GREEN: ColorScale = {
  50: '#f0fdf4',
  100: '#dcfce7',
  200: '#bbf7d0',
  300: '#86efac',
  400: '#4ade80',
  500: '#22c55e',
  600: '#16a34a',
  700: '#15803d',
  800: '#166534',
  900: '#14532d'
};

export const PLUM: ColorScale = {
  50: '#faf5fb',
  100: '#f3e8f6',
  200: '#e6d0ec',
  300: '#d2aede',
  400: '#b97fca',
  500: '#a057b3',
  600: '#853f98',
  700: '#6e337d',
  800: '#5b2b67',
  900: '#4b2455'
};

export const RED: ColorScale = {
  50: '#fef2f2',
  100: '#fee2e2',
  200: '#fecaca',
  300: '#fca5a5',
  400: '#f87171',
  500: '#ef4444',
  600: '#dc2626',
  700: '#b91c1c',
  800: '#991b1b',
  900: '#7f1d1d'
};

export const AMBER: ColorScale = {
  50: '#fffbeb',
  100: '#fef3c7',
  200: '#fde68a',
  300: '#fcd34d',
  400: '#fbbf24',
  500: '#f59e0b',
  600: '#d97706',
  700: '#b45309',
  800: '#92400e',
  900: '#78350f'
};

export const OLIVE: ColorScale = {
  50: '#f7f8f0',
  100: '#eceedb',
  200: '#d8dcb8',
  300: '#bcc389',
  400: '#9da85c',
  500: '#7f8b3f',
  600: '#636e30',
  700: '#4d5628',
  800: '#3f4623',
  900: '#353b20'
};

export const CRIMSON: ColorScale = {
  50: '#ffff1f3',
  100: '#ffe0e5',
  200: '#ffc7d0',
  300: '#ff9fb0',
  400: '#f76a84',
  500: '#e63a5e',
  600: '#c8244a',
  700: '#a71b3e',
  800: '#8c1938',
  900: '#771833'
};

export const LIME: ColorScale = {
  50: '#f7fee7',
  100: '#ecfccb',
  200: '#d9f99d',
  300: '#bef264',
  400: '#a3e635',
  500: '#84cc16',
  600: '#65a30d',
  700: '#4d7c0f',
  800: '#3f6212',
  900: '#365314'
};

export const STONE: ColorScale = {
  50: '#fafaf9',
  100: '#f5f5f4',
  200: '#e7e5e4',
  300: '#d6d3d1',
  400: '#a8a29e',
  500: '#78716c',
  600: '#57534e',
  700: '#44403c',
  800: '#292524',
  900: '#1c1917'
};
/** Common accent hues used by several exams. */
export const ACCENT = {
  gold: '#d4a017',
  amber: '#f59e0b',
  cyan: '#22d3ee',
  rose: '#fb7185',
  lime: '#84cc16',
  sky: '#38bdf8',
  red: '#ef4444',
  violet: '#a78bfa',
  emerald: '#34d399',
  orange: '#fb923c',
} as const;

/* _________________________________________________________________________________
 * Programmatic palette generation.
 *
 * For the long tail of exams we generate a full 50→900 ramp from a single
 * hue so every exam can have its own dedicated theme without hand-authoring
 * dozens of hex ramps. The lightness/saturation curve mirrors the shape of
 * the hand-tuned Tailwind-style scales above.
 *
 *________________________________________________________________________________ */

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');
  // Leading '#' is required: every consumer (React inline styles, CSS custom
  // properties) uses these strings verbatim as CSS colors. Without it the
  // declarations are invalid and silently dropped (e.g. invisible hub tiles).
  return `#${to(r)}${to(g)}${to(b)}`;
}

/** Lightness per ramp stop (0-1), from lightest (50) to darkest (900). */
const RAMP_LIGHTNESS: Record<keyof ColorScale, number> = {
  50: 0.965,
  100: 0.93,
  200: 0.85,
  300: 0.75,
  400: 0.64,
  500: 0.55,
  600: 0.47,
  700: 0.4,
  800: 0.33,
  900: 0.26,
};

/** Build a full {@link ColorScale} from a single hue (0-360). */
export function makeScale(hue: number, saturation = 0.66): ColorScale {
  const stops = Object.keys(RAMP_LIGHTNESS) as unknown as (keyof ColorScale)[];
  const scale = {} as ColorScale;
  for (const stop of stops) {
    const l = RAMP_LIGHTNESS[stop];
    // Ease saturation down at the very light end so 50/100 aren't neon.
    const s = l > 0.9 ? saturation * 0.55 : saturation;
    scale[stop] = hslToHex(hue, s, l);
  }
  return scale;
}

/** A bright accent hex derived from a hue, for badges and highlights. */
export function accentFromHue(hue: number): string {
  return hslToHex(hue, 0.85, 0.56);
}
