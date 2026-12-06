import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/levels';
import type { Program } from '../../types';

export function UnitCalendarPage() {
  const { slug } = useParams();
  const { unit, loading } = useUnit(slug);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });

  useEffect(() => {
    if (!unit) return;
    api.getProgramsForUnit(unit.id).then((list) => {
      setPrograms(list);
      const todayStr = new Date().toISOString().slice(0, 10);
      const next = list.find((p) => p.date >= todayStr) || list[0];
      if (next) {
        setSelectedDate(next.date);
      }
    });
  }, [unit]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const programsByDate = useMemo(() => {
    const map = new Map<string, Program[]>();
    for (const p of programs) {
      const list = map.get(p.date) || [];
      list.push(p);
      map.set(p.date, list);
    }
    return map;
  }, [programs]);

  const selectedPrograms = programsByDate.get(selectedDate) || [];

  if (loading || !unit) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Loading calendar...</div>;
  }

  return (
    <UnitShell unit={unit}>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900">{monthLabel}</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-12 sm:h-14" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const dayPrograms = programsByDate.get(iso) || [];
              const isSelected = selectedDate === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`flex h-12 flex-col items-center justify-center rounded-xl border text-xs font-semibold transition sm:h-14 ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : dayPrograms.length > 0
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-400'
                        : 'border-slate-100 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayPrograms.length > 0 && (
                    <span
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-white' : 'bg-emerald-600'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-emerald-600" />
            <h3 className="text-base font-extrabold text-slate-900">Programs on {formatDate(selectedDate)}</h3>
          </div>
          {selectedPrograms.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No programs scheduled on this date.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {selectedPrograms.map((p) => (
                <Link
                  key={p.id}
                  to={`/u/${unit.slug}/programs/${p.id}`}
                  className="block rounded-xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/30"
                >
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    {p.category}
                  </span>
                  <h4 className="mt-1.5 text-sm font-bold text-slate-900">{p.title}</h4>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {formatTime(p.start_time)} – {formatTime(p.end_time)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {p.venue}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </UnitShell>
  );
}
