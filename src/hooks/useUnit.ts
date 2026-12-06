import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { UnitSummary } from '../types';

export function useUnit(slug: string | undefined) {
  const [unit, setUnit] = useState<UnitSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getUnitBySlug(slug);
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
