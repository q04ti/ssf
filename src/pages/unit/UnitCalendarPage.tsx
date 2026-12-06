import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageSkeleton } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/levels';
import { ui } from '../../lib/ui';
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
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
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
    return <PageSkeleton rows={3} />;
  }

  return (
    <UnitShell unit={unit}>
      <div className="grid gap-8 lg:grid-cols-12">
        <div className={`${ui.panel} p-5 sm:p-6 lg:col-span-7`}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-extrabold text-[#111A14]">{monthLabel}</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#DCE3DD] bg-white text-[#111A14] hover:border-[#1B4D3E]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#DCE3DD] bg-white text-[#111A14] hover:border-[#1B4D3E]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-[#4E5D53]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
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
                  aria-label={`${formatDate(iso)}${dayPrograms.length > 0 ? `, ${dayPrograms.length} programs` : ''}`}
                  className={`flex h-12 flex-col items-center justify-center rounded-[10px] border text-xs font-semibold tabular-nums transition-colors sm:h-14 ${
                    isSelected
                      ? 'border-[#1B4D3E] bg-[#1B4D3E] text-white'
                      : dayPrograms.length > 0
                        ? 'border-[#1B4D3E] bg-white font-bold text-[#1B4D3E] hover:bg-[#F7F9F7]'
                        : 'border-[#E7ECE8] bg-white text-[#111A14] hover:bg-[#F7F9F7]'
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayPrograms.length > 0 && (
                    <span
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-white' : 'bg-[#1B4D3E]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className={`flex items-center gap-2 ${ui.sectionHeader}`}>
            <CalendarIcon className="h-4 w-4 text-[#1B4D3E]" aria-hidden="true" />
            <h3 className="font-display text-lg font-extrabold text-[#111A14]">
              Programs on {formatDate(selectedDate)}
            </h3>
          </div>
          {selectedPrograms.length === 0 ? (
            <p className="mt-4 text-sm text-[#4E5D53]">No programs scheduled on this date.</p>
          ) : (
            <div className={ui.dividerList}>
              {selectedPrograms.map((p) => (
                <Link
                  key={p.id}
                  to={`/u/${unit.slug}/programs/${p.id}`}
                  className="block py-4 transition-colors hover:bg-[#F7F9F7]"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
                    {p.category}
                  </span>
                  <h4 className="mt-1 break-words text-base font-bold text-[#111A14]">{p.title}</h4>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#4E5D53]">
                    <Clock className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
                    {formatTime(p.start_time)} to {formatTime(p.end_time)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#4E5D53]">
                    <MapPin className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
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
