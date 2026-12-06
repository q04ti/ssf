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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#4A5D52]">Loading calendar...</div>;
  }

  return (
    <UnitShell unit={unit}>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-[20px] border border-[#E3E7DF] bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#0F3D2E]">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="rounded-full border border-[#E3E7DF] bg-[#F7F5EF] p-2 text-[#0F3D2E] hover:bg-[#DCE8D5]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="rounded-full border border-[#E3E7DF] bg-[#F7F5EF] p-2 text-[#0F3D2E] hover:bg-[#DCE8D5]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-[#4A5D52]">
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
                  className={`flex h-12 flex-col items-center justify-center rounded-2xl border text-xs font-semibold transition sm:h-14 ${
                    isSelected
                      ? 'border-[#0F3D2E] bg-[#0F3D2E] text-white'
                      : dayPrograms.length > 0
                        ? 'border-[#A8C3A0] bg-[#DCE8D5] text-[#0F3D2E] hover:border-[#1B6B4A]'
                        : 'border-[#E3E7DF] bg-[#F7F5EF] text-[#14261C] hover:bg-[#DCE8D5]/40'
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayPrograms.length > 0 && (
                    <span
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-[#DCE8D5]' : 'bg-[#1B6B4A]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-[20px] border border-[#E3E7DF] bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 text-[#1B6B4A]" />
            <h3 className="font-display text-lg font-bold text-[#0F3D2E]">
              Programs on {formatDate(selectedDate)}
            </h3>
          </div>
          {selectedPrograms.length === 0 ? (
            <p className="mt-4 text-sm text-[#4A5D52]">No programs scheduled on this date.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {selectedPrograms.map((p) => (
                <Link
                  key={p.id}
                  to={`/u/${unit.slug}/programs/${p.id}`}
                  className="block rounded-2xl border border-[#E3E7DF] bg-[#F7F5EF] p-4 transition hover:border-[#A8C3A0] hover:bg-white"
                >
                  <span className="rounded-full bg-[#DCE8D5] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F3D2E]">
                    {p.category}
                  </span>
                  <h4 className="mt-2 text-sm font-bold text-[#14261C]">{p.title}</h4>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#4A5D52]">
                    <Clock className="h-3.5 w-3.5 text-[#1B6B4A]" />
                    {formatTime(p.start_time)} – {formatTime(p.end_time)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#4A5D52]">
                    <MapPin className="h-3.5 w-3.5 text-[#1B6B4A]" />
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
