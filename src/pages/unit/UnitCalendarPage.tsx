import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageSkeleton } from '../../components/StateViews';
import { SectionMarker } from '../../components/Motifs';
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
        <div className="ssf-grain relative overflow-hidden rounded-[28px] bg-[#FBEBC0] p-5 shadow-[0_14px_30px_-16px_rgba(122,74,12,0.4)] sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-ssf-ink">{monthLabel}</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-white text-ssf-ink shadow-sm hover:bg-[#FBE3D0]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] bg-white text-ssf-ink shadow-sm hover:bg-[#FBE3D0]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase text-ssf-muted">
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
                  className={`flex h-12 flex-col items-center justify-center rounded-[14px] border text-xs font-semibold tabular-nums transition-colors sm:h-14 ${
                    isSelected
                      ? 'border-ssf-orange bg-ssf-orange text-white'
                      : dayPrograms.length > 0
                        ? 'border-transparent bg-[#F3B9A4] font-bold text-ssf-ink hover:bg-[#E9836B]'
                        : 'border-transparent bg-white/70 text-ssf-ink hover:bg-white'
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayPrograms.length > 0 && (
                    <span
                      className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                        isSelected ? 'bg-ssf-card' : 'bg-ssf-green'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`lg:col-span-5 ${ui.panelPeach} self-start`}>
          <div className={`flex items-center gap-2 ${ui.sectionHeader}`}>
            <SectionMarker variant={0} />
            <CalendarIcon className="h-4 w-4 text-ssf-green" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-ssf-ink">
              Programs on {formatDate(selectedDate)}
            </h3>
          </div>
          {selectedPrograms.length === 0 ? (
            <p className="rounded-[16px] bg-white/60 px-4 py-4 text-sm text-ssf-ink/80">No programs scheduled on this date.</p>
          ) : (
            <div className={ui.dividerList}>
              {selectedPrograms.map((p) => (
                <Link
                  key={p.id}
                  to={`/u/${unit.slug}/programs/${p.id}`}
                  className={`${ui.row} block transition hover:bg-white hover:shadow-md`}
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ssf-green">
                    {p.category}
                  </span>
                  <h4 className="mt-1 break-words text-base font-bold text-ssf-ink">{p.title}</h4>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-ssf-muted">
                    <Clock className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                    {formatTime(p.start_time)} to {formatTime(p.end_time)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ssf-muted">
                    <MapPin className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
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
