import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { UnitSummary } from '../types';

// Last loaded unit per slug, so switching unit tabs shows content instantly
// while a background refresh keeps data current.
const unitCache = new Map<string, UnitSummary>();

/** Drop cached unit data (all units, or one slug) so the next load refetches counts and status. */
export function invalidateUnitCache(slug?: string) {
  if (slug) unitCache.delete(slug);
  else unitCache.clear();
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
      const data = await api.getUnitBySlug(slug);
      if (!data) {
        setError('Unit not found or not yet approved.');
      }
      if (data) unitCache.set(slug, data);
      else unitCache.delete(slug);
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
