import { TimelineRow } from '../../components/TimelineRow';
import { FileText, Paperclip, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { SectionHero } from '../../components/PageHeader';
import { CircularItemsSkeleton, SectionHeroSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { EmptyState, ErrorNotice, UnitLoadError } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import { ui } from '../../lib/ui';
import { useOnRefresh } from '../../lib/refresh';
import type { Circular } from '../../types';

const istDay = (ts: string) => {
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

function localMonth(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 7);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

function isRecent(iso: string): boolean {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  const age = Date.now() - t;
  return age >= 0 && age <= NEW_WINDOW_MS;
}

/** "PDF" / "Image" from the attachment URL extension, or null when it cannot be told. */
function attachmentKind(url?: string | null): 'PDF' | 'Image' | null {
  if (!url) return null;
  const path = url.split(/[?#]/)[0].toLowerCase();
  if (path.endsWith('.pdf')) return 'PDF';
  if (/\.(png|jpe?g|gif|webp|avif|heic|svg)$/.test(path)) return 'Image';
  return null;
}

export function UnitCircularsPage() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  useOnRefresh(() => setAttempt((n) => n + 1));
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
                className={`${ui.input} pl-9 max-sm:pl-7 max-sm:min-h-[44px] sm:min-h-[36px] max-sm:rounded-lg max-sm:px-2 max-sm:py-1.5 max-sm:text-xs max-sm:truncate ${keyword ? 'pr-9 max-sm:pr-8' : ''}`}
              />
              {keyword && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setKeyword('')}
                  className="absolute right-1 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ssf-muted hover:bg-ssf-subtle hover:text-ssf-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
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
            icon={FileText}
            title="No circulars published yet"
            description="Official notices published by this unit's committee will appear here."
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={FileText}
            title="No circulars match"
            description="Nothing matches your search. Clear the keyword or pick All Months to view every notice published by this unit."
            action={
              <button
                type="button"
                onClick={() => {
                  setKeyword('');
                  setMonthFilter('all');
                }}
                className="text-sm font-semibold text-ssf-green hover:underline"
              >
                Reset filters
              </button>
            }
          />
        </div>
      ) : (
        <div className={`${ui.panel} divide-y divide-ssf-border !py-2`}>
          {filtered.map((c) => (
            <TimelineRow
              key={c.id}
              label={c.category}
              title={c.title}
              dateKey={istDay(c.published_at)}
              upcoming={false}
              rail={false}
              datePill={
                (isRecent(c.published_at) || attachmentKind(c.attachment_url)) && (
                  <>
                    {isRecent(c.published_at) && (
                      <span className="rounded-full bg-ssf-green px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        New
                      </span>
                    )}
                    {attachmentKind(c.attachment_url) && (
                      <span className="rounded-full border border-ssf-border bg-ssf-subtle px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ssf-muted">
                        {attachmentKind(c.attachment_url)}
                      </span>
                    )}
                  </>
                )
              }
            >
              <p className="text-xs font-medium text-ssf-muted">Published {formatDate(c.published_at)}</p>
              {c.body?.trim() && (
                <p className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-ssf-muted">
                  {c.body}
                </p>
              )}
              {c.attachment_url && (
                <a
                  href={c.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  className={`${ui.btnSecondary} mt-3 text-xs`}
                >
                  <Paperclip className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                  View Attachment
                </a>
              )}
            </TimelineRow>
          ))}
        </div>
      )}
    </UnitShell>
  );
}
