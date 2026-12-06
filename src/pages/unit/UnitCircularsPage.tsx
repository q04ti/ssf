import { Paperclip, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { EmptyState, PageSkeleton } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/levels';
import { ui } from '../../lib/ui';
import type { Circular } from '../../types';

export function UnitCircularsPage() {
  const { slug } = useParams();
  const { unit, loading } = useUnit(slug);
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [keyword, setKeyword] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');

  useEffect(() => {
    if (!unit) return;
    api.getCircularsForUnit(unit.id).then(setCirculars);
  }, [unit]);

  const months = useMemo(() => {
    const set = new Set<string>();
    for (const c of circulars) {
      set.add(c.published_at.slice(0, 7));
    }
    return Array.from(set).sort().reverse();
  }, [circulars]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return circulars.filter((c) => {
      if (monthFilter !== 'all' && !c.published_at.startsWith(monthFilter)) return false;
      if (q && !c.title.toLowerCase().includes(q) && !c.body.toLowerCase().includes(q) && !c.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [circulars, keyword, monthFilter]);

  if (loading || !unit) {
    return <PageSkeleton rows={3} />;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-col gap-4 border-b border-[#E7ECE8] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-[26px] font-extrabold text-[#111A14]">Circulars and Notices</h2>
          <p className="mt-1 text-[15px] text-[#4E5D53]">
            Every official notice in one searchable archive so nothing gets buried in chat threads.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div>
            <label htmlFor="circ-search" className={ui.label}>
              Keyword
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
              <input
                id="circ-search"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search circulars..."
                aria-label="Search circulars"
                className={`${ui.input} pl-9`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="circ-month" className={ui.label}>
              Month
            </label>
            <select
              id="circ-month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by month"
              className={ui.input}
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
      </div>

      {circulars.length === 0 ? (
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
        <div className={ui.dividerList}>
          {filtered.map((c) => (
            <article key={c.id} className="py-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
                  {c.category}
                </span>
                <span className="text-xs font-medium text-[#4E5D53]">{formatDate(c.published_at)}</span>
              </div>
              <h3 className="mt-2 break-words text-lg font-bold text-[#111A14]">{c.title}</h3>
              <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed text-[#4E5D53]">
                {c.body}
              </p>
              {c.attachment_url && (
                <a
                  href={c.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  className={`${ui.btnSecondary} mt-4 text-xs`}
                >
                  <Paperclip className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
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
