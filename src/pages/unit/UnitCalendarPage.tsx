import { IconTile } from '../../components/Assets';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TimelineRow } from '../../components/TimelineRow';
import { DayPill } from '../../components/DayPill';
import { CalendarSkeleton, ProgramRowsSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { EmptyState, ErrorNotice, UnitLoadError } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/format';
import { isPastProgram } from '../../lib/levels';
import { ui } from '../../lib/ui';
import { useOnRefresh } from '../../lib/refresh';
import type { Program } from '../../types';

/** "Mon, 14 Dec" for a YYYY-MM-DD date. */
function formatHeadingDate(key: string): string {
  const d = new Date(`${key}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return key;
  const wd = d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
  const day = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${wd}, ${day}`;
}

export function UnitCalendarPage() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  useOnRefresh(() => setAttempt((n) => n + 1));
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [todayIso] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });

  useEffect(() => {
    if (!unit) return;
    let cancelled = false;
    api.getProgramsForUnit(unit.id).then((list) => {
      if (cancelled) return;
      setPrograms(list);
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const next = list.find((p) => p.date >= todayStr) || list[0];
      if (next) {
        setSelectedDate(next.date);
      }
      setDataError(null);
      setLoadedFor(unit.id);
    }).catch((err) => {
      if (!cancelled) setDataError(err instanceof Error ? err.message : 'Failed to load programs');
    });
    return () => {
      cancelled = true;
    };
  }, [unit, attempt]);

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

  if (error || (!loading && !unit)) {
    return <UnitLoadError message={error || 'Unit not found.'} onRetry={() => void reload()} />;
  }
  if (loading || !unit) {
    return (
      <UnitShellSkeleton>
        <CalendarSkeleton />
      </UnitShellSkeleton>
    );
  }
  const ready = loadedFor === unit.id;

  return (
    <UnitShell unit={unit}>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="relative min-w-0 overflow-hidden rounded-2xl bg-ssf-subtle p-5  sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-ssf-ink">{monthLabel}</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-ssf-ink  hover:bg-ssf-blue-tint"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-ssf-ink  hover:bg-ssf-blue-tint"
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
                  aria-current={iso === todayIso ? 'date' : undefined}
                  aria-pressed={isSelected}
                  className={`flex h-12 flex-col items-center justify-center rounded-xl border text-xs font-semibold tabular-nums transition-colors sm:h-14 ${
                    isSelected
                      ? 'border-ssf-green bg-ssf-green text-white'
                      : 'border-transparent bg-white text-ssf-ink hover:bg-ssf-green-tint'
                  } ${iso === todayIso && !isSelected ? 'ring-2 ring-inset ring-ssf-green' : ''} ${
                    iso === todayIso && isSelected ? 'ring-2 ring-inset ring-white/70' : ''
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayPrograms.length > 0 && (
                    <span className="mt-1 flex items-center gap-0.5" aria-hidden="true">
                      {dayPrograms.slice(0, 3).map((p) => (
                        <span
                          key={p.id}
                          className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-ssf-green'}`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`min-w-0 lg:col-span-5 ${ui.panel} self-start`}>
          <div className={`flex items-center gap-2.5 ${ui.sectionHeader}`}>
            <IconTile icon={CalendarIcon} />
            <h3 className="whitespace-nowrap text-lg font-bold text-ssf-ink">
              {formatHeadingDate(selectedDate)}
            </h3>
            <DayPill date={selectedDate} className="shrink-0" />
          </div>
          {dataError ? (
            <div>
              <ErrorNotice
                message={dataError}
                onRetry={() => {
                  setDataError(null);
                  setAttempt((n) => n + 1);
                }}
              />
            </div>
          ) : !ready ? (
            <ProgramRowsSkeleton count={2} />
          ) : selectedPrograms.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarIcon}
              title="No programs on this date"
              description="No programs scheduled on this date."
              action={
                <Link
                  to={`/u/${unit.slug}/programs`}
                  className={`${ui.btnSecondary} text-xs`}
                >
                  View all programs
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-ssf-border">
              {selectedPrograms.map((p) => (
                <TimelineRow
                  key={p.id}
                  label={p.category}
                  title={p.title}
                  dateKey={p.date}
                  upcoming={!isPastProgram(p)}
                  timeLabel={formatTime(p.start_time)}
                  rail={false}
                  meta={`${formatTime(p.start_time)} to ${formatTime(p.end_time)} at ${p.venue}`}
                >
                  <p className="flex items-center gap-1.5 text-xs text-ssf-muted">
                    <Clock className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                    {formatTime(p.start_time)} to {formatTime(p.end_time)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ssf-muted">
                    <MapPin className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                    {p.venue}
                  </p>
                  {p.description?.trim() && (
                    <p className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-ssf-muted">
                      {p.description}
                    </p>
                  )}
                  <Link
                    to={`/u/${unit.slug}/programs/${p.id}`}
                    className="mt-2 inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline"
                  >
                    View details
                  </Link>
                </TimelineRow>
              ))}
            </div>
          )}
        </div>
      </div>
    </UnitShell>
  );
}
