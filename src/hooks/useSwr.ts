import { useEffect, useState } from 'react';

// Module-level stale-while-revalidate store: tab changes inside a unit paint the last result
// instantly while a quiet background request refreshes it. Same API calls as before.
const store = new Map<string, unknown>();

/** Forget cached lists (all, or those whose key starts with `prefix`). */
export function clearSwr(prefix?: string) {
  if (!prefix) store.clear();
  else for (const k of store.keys()) if (k.startsWith(prefix)) store.delete(k);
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
    fetcher()
      .then((data) => {
        store.set(key, data);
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
