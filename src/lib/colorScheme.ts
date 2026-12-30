import { useSyncExternalStore } from 'react';

export type SchemePreference = 'light' | 'dark' | 'system';

const KEY = 'ssf:scheme';
const listeners = new Set<() => void>();

/** Light is the default. Dark only shows when the person picks it (or picks Auto and their phone is dark). */
export function getSchemePreference(): SchemePreference {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'dark' || v === 'system' ? v : 'light';
  } catch {
    return 'light';
  }
}

export function resolveDark(pref: SchemePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'system') return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
  return false;
}

/** Paints the page for the stored choice and updates the browser bar color. */
export function applyScheme(pref: SchemePreference = getSchemePreference()): void {
  const dark = resolveDark(pref);
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0B110E' : '#FFFFFF');
}

export function setSchemePreference(pref: SchemePreference): void {
  try {
    window.localStorage.setItem(KEY, pref);
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
  applyScheme(pref);
  listeners.forEach((l) => l());
}

/** Keeps "Auto" in step with the phone while the app is open. Call once at start. */
export function initColorScheme(): void {
  applyScheme();
  if (typeof matchMedia !== 'function') return;
  const mq = matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener?.('change', () => {
    if (getSchemePreference() === 'system') {
      applyScheme();
      listeners.forEach((l) => l());
    }
  });
}

/** True while the page is dark. */
export function useIsDark(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => resolveDark(getSchemePreference()),
    () => false,
  );
}
