import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Loading programs...</div>;
  }

  const visible = programs.filter((p) => {
    if (filter === 'upcoming') return !isPastProgram(p);
    if (filter === 'past') return isPastProgram(p);
    return true;
  });

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Programs &amp; Events</h2>
          <p className="text-sm text-slate-600">RSVP with one tap to reserve your seat and earn +5 bonus points.</p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {(['upcoming', 'past', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                filter === tab ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No {filter} programs found.
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => {
            const rsvps = p.rsvp_count ?? 0;
            const seatsLeft = p.max_seats !== null ? Math.max(0, p.max_seats - rsvps) : null;
            const priorityReserved = getPriorityReservedSeats(p.max_seats);
            return (
              <Link
                key={p.id}
                to={`/u/${unit.slug}/programs/${p.id}`}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  {p.image_url && (
                    <img src={p.image_url} alt={p.title} className="h-40 w-full object-cover" loading="lazy" />
                  )}
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {p.category}
                      </span>
                      {seatsLeft !== null && (
                        <span className="text-[11px] font-semibold text-amber-700">
                          {seatsLeft} seats left{priorityReserved > 0 ? ` (${priorityReserved} Gold priority)` : ''}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">{p.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{p.description}</p>
                    <div className="mt-3 space-y-1 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(p.date)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {formatTime(p.start_time)} – {formatTime(p.end_time)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {p.venue}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 text-slate-700">
                    <Users className="h-3.5 w-3.5 text-slate-400" />
                    {rsvps} RSVP{rsvps === 1 ? '' : 's'}
                  </span>
                  <span className="text-emerald-700">
                    {p.user_rsvp_status === 'going' ? 'Going ✓' : 'View & RSVP →'}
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
