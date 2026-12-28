import { clearSwr } from './useSwr';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { clearUnitSession, hydrateUnitSession, persistUnitRow } from '../lib/unitQueries';
import type { UnitSummary } from '../types';

// Last loaded unit per slug, so switching unit tabs shows content instantly
// while a background refresh keeps data current.
const unitCache = new Map<string, UnitSummary>();

// Slugs whose entry came from getUnitBySlug (not just the directory list), with the load time.
const freshAt = new Map<string, number>();
const FRESH_MS = 60_000;

// In-flight loads per slug, so a hover prefetch and the page mount share one request.
const inflight = new Map<string, Promise<UnitSummary | null>>();

function loadUnit(slug: string): Promise<UnitSummary | null> {
  const existing = inflight.get(slug);
  if (existing) return existing;
  const p = api
    .getUnitBySlug(slug)
    .then((data) => {
      if (data) {
        unitCache.set(slug, data);
        freshAt.set(slug, Date.now());
        persistUnitRow(slug, data);
      } else {
        unitCache.delete(slug);
        freshAt.delete(slug);
      }
      return data;
    })
    .finally(() => {
      inflight.delete(slug);
    });
  inflight.set(slug, p);
  return p;
}

/** Load a unit (shared with any in-flight request) and return it. Used by content prefetch. */
export function loadUnitShared(slug: string): Promise<UnitSummary | null> {
  return loadUnit(slug);
}

/** Cached unit row (seeded or fresh), if any. */
export function getCachedUnit(slug: string): UnitSummary | undefined {
  return unitCache.get(slug);
}

function isFresh(slug: string) {
  const at = freshAt.get(slug);
  return at !== undefined && Date.now() - at < FRESH_MS;
}

/**
 * Warm the unit cache ahead of navigation. A directory-seeded entry does not count as loaded:
 * the request is issued unless a recent getUnitBySlug result exists. Errors are swallowed.
 */
export function prefetchUnit(slug: string) {
  if (isFresh(slug) || inflight.has(slug)) return;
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
  api.clearPublicUnitsCache();
  clearUnitSession(slug);
  if (slug) {
    unitCache.delete(slug);
    freshAt.delete(slug);
  } else {
    unitCache.clear();
    freshAt.clear();
  }
  // Writes that change a unit also change its lists and points, so forget the stale-while-revalidate rows.
  clearSwr();
}

/** True when the unit page can render its header immediately (no skeleton). */
export function hasCachedUnit(slug: string) {
  return unitCache.has(slug);
}

/** Cached row, else a saved copy (localStorage) (restored synchronously, still revalidated). */
function initialUnit(slug: string | undefined): UnitSummary | null {
  if (!slug) return null;
  const cached = unitCache.get(slug);
  if (cached) return cached;
  const saved = hydrateUnitSession(slug);
  if (saved) unitCache.set(slug, saved);
  return saved;
}

export function useUnit(slug: string | undefined) {
  const [unit, setUnit] = useState<UnitSummary | null>(() => initialUnit(slug));
  const [loading, setLoading] = useState(!(slug && unitCache.has(slug)));
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!slug) return;
    if (!unitCache.has(slug)) setLoading(true);
    setError(null);
    // A getUnitBySlug result from the last minute (for example a prefetch) is current enough.
    if (isFresh(slug) && unitCache.has(slug)) {
      setUnit(unitCache.get(slug) ?? null);
      setLoading(false);
      return;
    }
    try {
      const data = await loadUnit(slug);
      if (!data) {
        setError('Unit not found or not yet approved.');
      }
      setUnit(data);
    } catch (err) {
      // Offline with a saved copy: keep showing it (the offline banner explains) instead of an error screen.
      const offlineWithCopy = typeof navigator !== 'undefined' && navigator.onLine === false && unitCache.has(slug);
      if (!offlineWithCopy) setError(err instanceof Error ? err.message : 'Failed to load unit');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { unit, loading, error, reload };
}
