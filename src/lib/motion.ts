/** Motion budget helpers. All functions are safe to call during SSR or in old browsers. */

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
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
