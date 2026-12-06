import { Paperclip, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/levels';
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
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-8 w-48 rounded-lg bg-[#EEF2EC]" />
      </div>
    );
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-col gap-4 border-b border-[#E5EAE6] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">Circulars and Notices</h2>
          <p className="mt-1 text-[15px] text-[#465F4C]">
            Every official notice in one searchable archive so nothing gets buried in chat threads.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div>
            <label htmlFor="circ-search" className="mb-1 block text-[13px] font-semibold text-[#14261B]">
              Keyword
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#465F4C]" />
              <input
                id="circ-search"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search circulars..."
                aria-label="Search circulars"
                className="min-h-[44px] rounded-[12px] border border-[#D6DFC8] bg-white py-2 pl-9 pr-3 text-sm text-[#14261B] outline-none focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
              />
            </div>
          </div>
          <div>
            <label htmlFor="circ-month" className="mb-1 block text-[13px] font-semibold text-[#14261B]">
              Month
            </label>
            <select
              id="circ-month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by month"
              className="min-h-[44px] rounded-[12px] border border-[#D6DFC8] bg-white px-3 py-2 text-sm text-[#14261B] outline-none focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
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

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-[16px] border border-[#D6DFC8] bg-white p-10 text-center text-sm text-[#465F4C]">
          No circulars match your search. Clear the keyword or select All Months to view every notice.
        </div>
      ) : (
        <div className="divide-y divide-[#E5EAE6]">
          {filtered.map((c) => (
            <article key={c.id} className="py-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#356E3E]">
                  {c.category}
                </span>
                <span className="text-xs font-medium text-[#465F4C]">{formatDate(c.published_at)}</span>
              </div>
              <h3 className="mt-2 text-lg font-bold text-[#14261B]">{c.title}</h3>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-[#465F4C]">{c.body}</p>
              {c.attachment_url && (
                <a
                  href={c.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B] hover:border-[#245330]"
                >
                  <Paperclip className="h-3.5 w-3.5 text-[#356E3E]" />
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
