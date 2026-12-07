import type { CSSProperties } from 'react';

/** The default swatch stored in units.theme_colour. It maps to the SSF green, so default units look unchanged. */
const DEFAULT_THEME_COLOUR = '#059669';
const MIN_CONTRAST = 4.5;

type Rgb = [number, number, number];

function parseHex(input: string | null | undefined): Rgb | null {
  if (!input) return null;
  const m = /^#?([0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

function mix(a: Rgb, b: Rgb, weightOfB: number): Rgb {
  return [0, 1, 2].map((i) => a[i] * (1 - weightOfB) + b[i] * weightOfB) as Rgb;
}

function luminance([r, g, b]: Rgb): number {
  const [lr, lg, lb] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

/**
 * CSS variables for a unit's accent, or undefined when the unit uses the SSF default.
 * The accent is darkened until it reaches WCAG AA (4.5:1) against white and against its own
 * tint, so white button text and accent links on white or tinted surfaces stay readable.
 */
export function getUnitAccentStyle(themeColour: string | null | undefined): CSSProperties | undefined {
  const base = parseHex(themeColour);
  if (!base || themeColour?.toLowerCase() === DEFAULT_THEME_COLOUR) return undefined;

  let accent = base;
  for (let i = 0; i < 40; i++) {
    const tint = mix(accent, WHITE, 0.92);
    if (contrastRatio(accent, WHITE) >= MIN_CONTRAST && contrastRatio(accent, tint) >= MIN_CONTRAST) break;
    accent = mix(accent, BLACK, 0.05);
  }

  return {
    '--color-unit-accent': toHex(accent),
    '--color-unit-accent-dark': toHex(mix(accent, BLACK, 0.25)),
    '--color-unit-accent-tint': toHex(mix(accent, WHITE, 0.92)),
    '--color-unit-accent-border': toHex(mix(accent, WHITE, 0.72)),
  } as CSSProperties;
}

export function unitThemeClass(style: CSSProperties | undefined): string {
  return style ? 'unit-themed' : '';
}
