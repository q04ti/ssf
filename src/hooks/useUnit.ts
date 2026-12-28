import { clearSwr } from './useSwr';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { UnitSummary } from '../types';

// Last loaded unit per slug, so switching unit tabs shows content instantly
// while a background refresh keeps data current.
const unitCache = new Map<string, UnitSummary>();

// In-flight loads per slug, so a hover prefetch and the page mount share one request.
const inflight = new Map<string, Promise<UnitSummary | null>>();

function loadUnit(slug: string): Promise<UnitSummary | null> {
  const existing = inflight.get(slug);
  if (existing) return existing;
  const p = api
    .getUnitBySlug(slug)
    .then((data) => {
      if (data) unitCache.set(slug, data);
      else unitCache.delete(slug);
      return data;
    })
    .finally(() => {
      inflight.delete(slug);
    });
  inflight.set(slug, p);
  return p;
}

/** Warm the unit cache ahead of navigation. Errors are swallowed; the page load reports them. */
export function prefetchUnit(slug: string) {
  if (unitCache.has(slug) || inflight.has(slug)) return;
  loadUnit(slug).catch(() => undefined);
}

/** Seed the cache from the public directory list (same summary rows getUnitBySlug returns). */
export function seedUnitCache(units: UnitSummary[]) {
  for (const u of units) {
    if (u.slug && !unitCache.has(u.slug)) unitCache.set(u.slug, u);
  }
}

/** Drop cached unit data (all units, or one slug) so the next load refetches counts and status. */
export function invalidateUnitCache(slug?: string) {
  if (slug) unitCache.delete(slug);
  else unitCache.clear();
  // Writes that change a unit also change its lists and points, so forget the stale-while-revalidate rows.
  clearSwr();
}

/** True when the unit page can render its header immediately (no skeleton). */
export function hasCachedUnit(slug: string) {
  return unitCache.has(slug);
}

export function useUnit(slug: string | undefined) {
  const [unit, setUnit] = useState<UnitSummary | null>(
    slug ? (unitCache.get(slug) ?? null) : null
  );
  const [loading, setLoading] = useState(!(slug && unitCache.has(slug)));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!slug) return;
    if (!unitCache.has(slug)) setLoading(true);
    setError(null);
    try {
      const data = await loadUnit(slug);
      if (!data) {
        setError('Unit not found or not yet approved.');
      }
      setUnit(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load unit');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { unit, loading, error, reload };
}
