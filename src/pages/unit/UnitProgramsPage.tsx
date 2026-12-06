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
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-8 w-48 rounded-lg bg-[#EEF2EC]" />
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-[16px] bg-[#F5F8F4]" />
          ))}
        </div>
      </div>
    );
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
          <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">Programs and Events</h2>
          <p className="mt-1 text-[15px] text-[#465F4C]">
            RSVP with one tap to reserve your seat and earn 5 bonus points when you attend.
          </p>
        </div>
        <div className="inline-flex rounded-[12px] border border-[#D6DFC8] bg-white p-1">
          {(['upcoming', 'past', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[38px] rounded-[9px] px-4 py-1.5 text-xs font-semibold capitalize transition duration-150 ${
                filter === tab ? 'bg-[#245330] text-white' : 'text-[#465F4C] hover:text-[#14261B]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 rounded-[16px] border border-[#D6DFC8] bg-white p-10 text-center text-sm text-[#465F4C]">
          No {filter} programs found.
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => {
            const rsvps = p.rsvp_count ?? 0;
            const seatsLeft = p.max_seats !== null ? Math.max(0, p.max_seats - rsvps) : null;
            const priorityReserved = getPriorityReservedSeats(p.max_seats);
            return (
              <Link
                key={p.id}
                to={`/u/${unit.slug}/programs/${p.id}`}
                className="flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#D6DFC8] bg-white shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] transition duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(20,40,25,0.08),0_16px_32px_rgba(20,40,25,0.12)]"
              >
                <div>
                  {p.image_url && (
                    <img src={p.image_url} alt={p.title} className="h-44 w-full object-cover" loading="lazy" />
                  )}
                  <div className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#356E3E]">
                        {p.category}
                      </span>
                      {seatsLeft !== null && (
                        <span className="text-[11px] font-semibold tabular-nums text-[#7A5C12]">
                          {seatsLeft} seats left{priorityReserved > 0 ? ` (${priorityReserved} Gold priority)` : ''}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#14261B]">{p.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#465F4C]">{p.description}</p>
                    <div className="mt-4 space-y-1.5 text-xs text-[#465F4C]">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#356E3E]" />
                        {formatDate(p.date)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#356E3E]" />
                        {formatTime(p.start_time)} to {formatTime(p.end_time)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#356E3E]" />
                        {p.venue}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[#E5EAE6] px-6 py-4 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 tabular-nums text-[#465F4C]">
                    <Users className="h-3.5 w-3.5 text-[#356E3E]" />
                    {rsvps} RSVP{rsvps === 1 ? '' : 's'}
                  </span>
                  <span className="text-[#245330]">
                    {p.user_rsvp_status === 'going' ? 'Going ✓' : 'View and RSVP'}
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
