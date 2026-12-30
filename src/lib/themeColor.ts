import { useEffect } from 'react';

const isDark = () => document.documentElement.classList.contains('dark');
const base = () => (isDark() ? '#0B110E' : '#FFFFFF');

function tint(hex: string | null | undefined, amount: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex ?? '').trim());
  if (!m || isDark()) return base();
  const n = parseInt(m[1], 16);
  const mixed = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(255 * (1 - amount) + c * amount));
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function meta(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
}

/**
 * Colors the phone status bar to match the top of the page: white washed with a little of the unit
 * accent, the same wash the page background paints at the top. Restores white on leave.
 */
export function useStatusBarTint(accentHex: string | null | undefined): void {
  useEffect(() => {
    const tag = meta();
    if (!tag) return;
    tag.setAttribute('content', tint(accentHex, 0.07));
    return () => tag.setAttribute('content', base());
  }, [accentHex]);
}
