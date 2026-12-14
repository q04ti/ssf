import { ClampedText } from '../../components/ClampedText';
import { Paperclip, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { SectionHero } from '../../components/PageHeader';
import { CircularItemsSkeleton, SectionHeroSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { EmptyState, ErrorNotice, UnitLoadError } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/levels';
import { ui } from '../../lib/ui';
import type { Circular } from '../../types';

function localMonth(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 7);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function UnitCircularsPage() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');

  useEffect(() => {
    if (!unit) return;
    let cancelled = false;
    api.getCircularsForUnit(unit.id).then((list) => {
      if (cancelled) return;
      setCirculars(list);
      setDataError(null);
      setLoadedFor(unit.id);
    }).catch((err) => {
      if (!cancelled) setDataError(err instanceof Error ? err.message : 'Failed to load circulars');
    });
    return () => {
      cancelled = true;
    };
  }, [unit, attempt]);

  const months = useMemo(() => {
    const set = new Set<string>();
    for (const c of circulars) {
      set.add(localMonth(c.published_at));
    }
    return Array.from(set).sort().reverse();
  }, [circulars]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return circulars.filter((c) => {
      if (monthFilter !== 'all' && localMonth(c.published_at) !== monthFilter) return false;
      if (q && !c.title.toLowerCase().includes(q) && !c.body.toLowerCase().includes(q) && !c.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [circulars, keyword, monthFilter]);

  if (error || (!loading && !unit)) {
    return <UnitLoadError message={error || 'Unit not found.'} onRetry={() => void reload()} />;
  }
  if (loading || !unit) {
    return (
      <UnitShellSkeleton>
        <SectionHeroSkeleton />
        <CircularItemsSkeleton />
      </UnitShellSkeleton>
    );
  }
  const ready = loadedFor === unit.id;

  return (
    <UnitShell unit={unit}>
      <SectionHero
        variant="mosaic"
        title="Circulars and Notices"
        subtitle="Every official notice in one searchable archive so nothing gets buried in chat threads."
        actions={
        <div className="flex flex-row flex-nowrap gap-2 rounded-2xl bg-white p-3 sm:flex-wrap sm:gap-3">
          <div className="min-w-0 flex-1 transition-[flex-grow] duration-300 focus-within:flex-[4] motion-reduce:transition-none sm:flex-none sm:transition-none">
            <label htmlFor="circ-search" className={`${ui.label} sr-only sm:not-sr-only`}>
              Keyword
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-ssf-muted max-sm:left-2 max-sm:top-2.5 max-sm:h-3.5 max-sm:w-3.5" aria-hidden="true" />
              <input
                id="circ-search"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search circulars..."
                aria-label="Search circulars"
                className={`${ui.input} pl-9 max-sm:pl-7 max-sm:min-h-[44px] sm:min-h-[36px] max-sm:rounded-lg max-sm:px-2 max-sm:py-1.5 max-sm:text-xs max-sm:truncate`}
              />
            </div>
          </div>
          <div className="min-w-0 flex-1 transition-[flex-grow] duration-300 focus-within:flex-[4] motion-reduce:transition-none sm:flex-none sm:transition-none">
            <label htmlFor="circ-month" className={`${ui.label} sr-only sm:not-sr-only`}>
              Month
            </label>
            <select
              id="circ-month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by month"
              className={`${ui.input} max-sm:min-h-[44px] sm:min-h-[36px] max-sm:rounded-lg max-sm:px-2 max-sm:py-1.5 max-sm:text-xs max-sm:truncate`}
            >
              <option value="all">All Months</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
        }
      />

      {dataError ? (
        <div className="mt-8">
          <ErrorNotice
            message={dataError}
            onRetry={() => {
              setDataError(null);
              setAttempt((n) => n + 1);
            }}
          />
        </div>
      ) : !ready ? (
        <CircularItemsSkeleton />
      ) : circulars.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No circulars published yet"
            description="Official notices published by this unit's committee will appear here."
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No circulars match your search"
            description="Clear the keyword or pick All Months to view every notice published by this unit."
          />
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((c) => (
            <article key={c.id} className={`${ui.panel} border-l-2 border-ssf-blue`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-ssf-subtle px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ssf-blue">
                  {c.category}
                </span>
                <span className="text-xs font-medium text-ssf-muted">{formatDate(c.published_at)}</span>
              </div>
              <h3 className="mt-2 break-words text-lg font-bold text-ssf-ink">{c.title}</h3>
              <ClampedText
                text={c.body}
                className="mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed text-ssf-muted"
              />
              {c.attachment_url && (
                <a
                  href={c.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  className={`${ui.btnSecondary} mt-4 text-xs`}
                >
                  <Paperclip className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                  View Attachment
                </a>
              )}
            </article>
          ))}
        </div>
      )}
    </UnitShell>
  );
}
