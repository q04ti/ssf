/** Motion budget helpers. All functions are safe to call during SSR or in old browsers. */
import { useSyncExternalStore } from 'react';

interface NetworkInfo {
  saveData?: boolean;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInfo;
}

/** True when the user asked the OS or browser to reduce motion. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** True on devices that likely cannot afford extra animation (few cores, little memory, data saver). */
export function isLowEnd(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithHints;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) return true;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  return nav.connection?.saveData === true;
}

/** Gate for decorative, continuous or heavy motion (confetti, parallax, ambient loops). */
export function canRunHeavyMotion(): boolean {
  return !prefersReducedMotion() && !isLowEnd();
}

/** Short vibration for tactile feedback. No-op where unsupported or when motion is reduced. */
export function haptic(pattern: number | number[] = 10): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers throw when vibrate is blocked by policy. Feedback is optional.
  }
}

/**
 * Live store for motion preferences. Reduced motion and the data saver flag can change while the
 * app is open, so components read them through useSyncExternalStore instead of once at mount.
 */
function subscribeMotion(onChange: () => void): () => void {
  const cleanups: Array<() => void> = [];
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener?.('change', onChange);
    cleanups.push(() => mq.removeEventListener?.('change', onChange));
  }
  if (typeof navigator !== 'undefined') {
    const conn = (navigator as NavigatorWithHints).connection;
    conn?.addEventListener?.('change', onChange);
    cleanups.push(() => conn?.removeEventListener?.('change', onChange));
  }
  return () => cleanups.forEach((fn) => fn());
}

/** Live prefers-reduced-motion value. */
export function useReducedMotionLive(): boolean {
  return useSyncExternalStore(subscribeMotion, prefersReducedMotion, () => false);
}

/** Live version of canRunHeavyMotion(). Reacts to reduced motion and data saver changes. */
export function useCanRunHeavyMotion(): boolean {
  return useSyncExternalStore(subscribeMotion, canRunHeavyMotion, () => false);
}
