import { useEffect, useRef } from 'react';

const REFRESH_EVENT = 'ssf:refresh';

/** Ask every subscribed page to re-run its existing load function (pull to refresh). */
export function requestRefresh(): void {
  window.dispatchEvent(new CustomEvent(REFRESH_EVENT));
}

/** Subscribe to refresh requests. Returns the unsubscribe function. */
export function onRefresh(callback: () => void): () => void {
  window.addEventListener(REFRESH_EVENT, callback);
  return () => window.removeEventListener(REFRESH_EVENT, callback);
}

/** Runs `callback` whenever a refresh is requested. The latest callback is always used. */
export function useOnRefresh(callback: () => void): void {
  const ref = useRef(callback);
  useEffect(() => {
    ref.current = callback;
  });
  useEffect(() => onRefresh(() => ref.current()), []);
}
