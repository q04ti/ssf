import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, PageSkeleton } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate, formatTime, getPriorityReservedSeats, isPastProgram } from '../../lib/levels';
import type { Program } from '../../types';

export function UnitProgramsPage() {
  const { slug } = useParams();
  const { unit, loading } = useUnit(slug);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');

  useEffect(() => {
    if (!unit) return;
    api.getProgramsForUnit(unit.id).then(setPrograms);
  }, [unit]);

  if (loading || !unit) {
    return <PageSkeleton rows={3} />;
  }

  const visible = programs.filter((p) => {
    if (filter === 'upcoming') return !isPastProgram(p);
    if (filter === 'past') return isPastProgram(p);
    return true;
  });

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ssf-divider pb-6">
        <div>
          <h2 className="font-display text-[26px] font-bold text-ssf-ink">Programs and Events</h2>
          <p className="mt-1 text-[15px] text-ssf-muted">
            RSVP with one tap to reserve your seat and earn 5 bonus points when you attend.
          </p>
        </div>
        <div className="inline-flex rounded-[12px] border border-ssf-border bg-ssf-card p-1">
          {(['upcoming', 'past', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[38px] rounded-[8px] px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                filter === tab ? 'bg-ssf-green text-white' : 'text-ssf-muted hover:text-ssf-ink'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={`No ${filter} programs`}
            description="Check another filter or come back once the unit committee adds new dates."
          />
        </div>
      ) : (
        <div className="divide-y divide-ssf-divider">
          {visible.map((p) => {
            const rsvps = p.rsvp_count ?? 0;
            const seatsLeft = p.max_seats !== null ? Math.max(0, p.max_seats - rsvps) : null;
            const priorityReserved = getPriorityReservedSeats(p.max_seats);
            return (
              <Link
                key={p.id}
                to={`/u/${unit.slug}/programs/${p.id}`}
                className="flex flex-col justify-between gap-4 py-6 transition-colors hover:bg-ssf-subtle sm:flex-row sm:items-center sm:px-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-ssf-green">
                      {p.category}
                    </span>
                    {seatsLeft !== null && (
                      <span className="text-xs font-semibold tabular-nums text-ssf-amber-text">
                        {seatsLeft} seats left{priorityReserved > 0 ? ` (${priorityReserved} Gold priority)` : ''}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 break-words text-lg font-bold text-ssf-ink">{p.title}</h3>
                  <p className="mt-1 line-clamp-2 break-words text-sm text-ssf-muted">{p.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ssf-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                      {formatDate(p.date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                      {formatTime(p.start_time)} to {formatTime(p.end_time)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                      {p.venue}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 tabular-nums text-ssf-muted">
                    <Users className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                    {rsvps} RSVP{rsvps === 1 ? '' : 's'}
                  </span>
                  <span className="text-ssf-green">
                    {p.user_rsvp_status === 'going' ? 'Going' : 'View and RSVP'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </UnitShell>
  );
}
