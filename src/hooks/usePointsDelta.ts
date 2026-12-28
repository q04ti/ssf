import { useEffect, useState } from 'react';

const SHOW_MS = 2400;

function readStored(storageKey: string): number | null {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) return null;
    const value = JSON.parse(raw) as unknown;
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStored(storageKey: string, value: number) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked. The ticker is optional, so ignore it.
  }
}

/**
 * Returns the change in `points` since the value last stored under `key`, for a few seconds, or 0.
 * Scope `key` by user id and unit. Nothing is reported on the first load for a key, when `points` is
 * not loaded yet (null or undefined), or when the value did not change.
 */
export function usePointsDelta(key: string | null, points: number | null | undefined): number {
  const [state, setState] = useState<{ key: string | null; last: number | null; delta: number }>({
    key: null,
    last: null,
    delta: 0,
  });
  const valid = key !== null && typeof points === 'number' && Number.isFinite(points);

  // Adjust state while rendering (React's documented pattern) so no effect has to set state.
  if (valid && (state.key !== key || state.last !== points)) {
    const previous = state.key === key ? state.last : readStored(`ssf:points:${key}`);
    setState({ key, last: points, delta: previous === null ? 0 : points - previous });
  }

  useEffect(() => {
    if (valid) writeStored(`ssf:points:${key}`, points);
  }, [valid, key, points]);

  const delta = state.key === key ? state.delta : 0;
  useEffect(() => {
    if (delta === 0) return;
    const timer = window.setTimeout(() => setState((s) => ({ ...s, delta: 0 })), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [delta, state.last]);

  return delta;
}
