import { canRunHeavyMotion } from './motion';

type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

/** True on touch devices that can report orientation and where motion is allowed. */
export function canTiltPhone(): boolean {
  if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') return false;
  if (!canRunHeavyMotion()) return false;
  return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
}

/** Must be called directly from a click handler: iOS only shows the permission prompt for user gestures. */
export async function requestTiltPermission(): Promise<boolean> {
  const ctor = (typeof DeviceOrientationEvent === 'undefined' ? null : DeviceOrientationEvent) as OrientationCtor | null;
  if (!ctor) return false;
  if (typeof ctor.requestPermission !== 'function') return true;
  try {
    return (await ctor.requestPermission()) === 'granted';
  } catch {
    return false;
  }
}

