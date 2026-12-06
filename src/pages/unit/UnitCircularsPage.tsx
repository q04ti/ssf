import { FileText, Paperclip, Search } from 'lucide-react';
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
      set.add(c.published_at.slice(0, 7)); // YYYY-MM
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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Loading circulars...</div>;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Circulars &amp; Notices</h2>
          <p className="text-sm text-slate-600">
            Every official notice in one searchable archive—never lost in WhatsApp chats.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search circulars..."
              aria-label="Search circulars"
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500"
            />
          </div>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by month"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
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

      <div className="mt-5 space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No circulars match your search.
          </div>
        ) : (
          filtered.map((c) => (
            <article key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  <FileText className="h-3.5 w-3.5" />
                  {c.category}
                </span>
                <span className="text-xs font-medium text-slate-500">{formatDate(c.published_at)}</span>
              </div>
              <h3 className="mt-2.5 text-lg font-bold text-slate-900">{c.title}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{c.body}</p>
              {c.attachment_url && (
                <a
                  href={c.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Paperclip className="h-3.5 w-3.5 text-emerald-600" />
                  View Attachment
                </a>
              )}
            </article>
          ))
        )}
      </div>
    </UnitShell>
  );
}
