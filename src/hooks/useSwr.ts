import { useEffect, useState } from 'react';

// Module-level stale-while-revalidate store: tab changes inside a unit paint the last result
// instantly while a quiet background request refreshes it. Same API calls as before.
const store = new Map<string, unknown>();

// Requests started ahead of a mount (hover or viewport prefetch). A mounting useSwr with the same key
// awaits the same promise, and skips its own request while the preloaded result is still fresh.
const pending = new Map<string, Promise<unknown>>();
const preloadedAt = new Map<string, number>();
const PRELOAD_FRESH_MS = 30_000;

// Bumped by every clearSwr. A request that started before a write must not put its (possibly stale) result back.
let epoch = 0;
export const swrEpoch = () => epoch;

const clearListeners = new Set<(prefix?: string) => void>();

/** Run `fn` whenever clearSwr is called (other caches that must reset with the lists). */
export function onClearSwr(fn: (prefix?: string) => void) {
  clearListeners.add(fn);
}

/** Forget cached lists (all, or those whose key starts with `prefix`). */
export function clearSwr(prefix?: string) {
  epoch += 1;
  if (!prefix) {
    store.clear();
    pending.clear();
    preloadedAt.clear();
  } else {
    for (const k of [...store.keys()]) if (k.startsWith(prefix)) store.delete(k);
    for (const k of [...pending.keys()]) if (k.startsWith(prefix)) pending.delete(k);
    for (const k of [...preloadedAt.keys()]) if (k.startsWith(prefix)) preloadedAt.delete(k);
  }
  for (const fn of clearListeners) fn(prefix);
}

/** Put a value in the store without a request (for example, data restored from sessionStorage). Never overwrites. */
export function seedSwr(key: string, data: unknown) {
  if (!store.has(key)) store.set(key, data);
}

/** The stored result for `key`, if any (fresh or not). Lets a page paint a prefetched list on its first render. */
export function peekSwr<T>(key: string): T | undefined {
  return store.get(key) as T | undefined;
}

/** True when `key` has a stored result or a request already running (a prefetch served it). */
export function hasSwrOrPending(key: string): boolean {
  return store.has(key) || pending.has(key);
}

/** Start `fetcher()` for `key` now. Shares an in-flight request and skips when a fresh result exists. */
export function preloadSwr<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const running = pending.get(key);
  if (running) return running as Promise<T>;
  const at = preloadedAt.get(key);
  if (at !== undefined && Date.now() - at < PRELOAD_FRESH_MS && store.has(key)) {
    return Promise.resolve(store.get(key) as T);
  }
  const p = fetcher()
    .then((data) => {
      if (pending.get(key) === p) {
        store.set(key, data);
        preloadedAt.set(key, Date.now());
      }
      return data;
    })
    .finally(() => {
      if (pending.get(key) === p) pending.delete(key);
    });
  pending.set(key, p);
  return p;
}

interface SwrState<T> {
  data: T | undefined;
  error: string | null;
}

/**
 * Loads `fetcher()` whenever `key` or `attempt` changes. While loading, returns the cached value for
 * `key` (if any). `key` null disables the request. Errors keep any cached data on screen.
 */
export function useSwr<T>(
  key: string | null,
  fetcher: () => Promise<T>,
  errorText: string,
  attempt = 0,
): SwrState<T> {
  const [fresh, setFresh] = useState<{ key: string; data: T } | null>(null);
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const startedAt = epoch;
    // First load after a preload: reuse its in-flight request or fresh result instead of asking again.
    const preloaded = attempt === 0 ? preloadedAt.get(key) : undefined;
    const reuse = attempt === 0 && preloaded !== undefined && Date.now() - preloaded < PRELOAD_FRESH_MS && store.has(key);
    if (attempt === 0) preloadedAt.delete(key);
    const request: Promise<T> = reuse
      ? Promise.resolve(store.get(key) as T)
      : ((attempt === 0 ? pending.get(key) : undefined) as Promise<T> | undefined) ?? fetcher();
    request
      .then((data) => {
        if (startedAt === epoch) store.set(key, data);
        if (cancelled) return;
        setFresh({ key, data });
        setFailed(null);
      })
      .catch((err) => {
        if (!cancelled) setFailed({ key, message: err instanceof Error ? err.message : errorText });
      });
    return () => {
      cancelled = true;
    };
    // The fetcher is an inline closure over `key`; re-running on its identity would refetch every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const data = key ? (fresh?.key === key ? fresh.data : (store.get(key) as T | undefined)) : undefined;
  const error = key && failed?.key === key ? failed.message : null;
  return { data, error };
}
