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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#4A5D52]">Loading programs...</div>;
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
          <h2 className="font-display text-2xl font-bold text-[#0F3D2E]">Programs &amp; Events</h2>
          <p className="text-sm text-[#4A5D52]">RSVP with one tap to reserve your seat and earn +5 bonus points.</p>
        </div>
        <div className="inline-flex rounded-full border border-[#E3E7DF] bg-white p-1">
          {(['upcoming', 'past', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                filter === tab ? 'bg-[#0F3D2E] text-white' : 'text-[#4A5D52] hover:bg-[#DCE8D5]/50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 rounded-[20px] border border-[#E3E7DF] bg-white p-10 text-center text-sm text-[#4A5D52]">
          No {filter} programs found.
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p) => {
            const rsvps = p.rsvp_count ?? 0;
            const seatsLeft = p.max_seats !== null ? Math.max(0, p.max_seats - rsvps) : null;
            const priorityReserved = getPriorityReservedSeats(p.max_seats);
            return (
              <Link
                key={p.id}
                to={`/u/${unit.slug}/programs/${p.id}`}
                className="flex flex-col justify-between overflow-hidden rounded-[20px] border border-[#E3E7DF] bg-white transition hover:-translate-y-0.5 hover:border-[#A8C3A0] hover:shadow-[0_10px_28px_rgba(15,61,46,0.06)]"
              >
                <div>
                  {p.image_url && (
                    <img src={p.image_url} alt={p.title} className="h-40 w-full object-cover" loading="lazy" />
                  )}
                  <div className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-full bg-[#DCE8D5] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F3D2E]">
                        {p.category}
                      </span>
                      {seatsLeft !== null && (
                        <span className="text-[11px] font-semibold text-[#7C5D1A]">
                          {seatsLeft} seats left{priorityReserved > 0 ? ` (${priorityReserved} Gold priority)` : ''}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-[#14261C]">{p.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-[#4A5D52]">{p.description}</p>
                    <div className="mt-3.5 space-y-1 text-xs text-[#4A5D52]">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#1B6B4A]" />
                        {formatDate(p.date)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#1B6B4A]" />
                        {formatTime(p.start_time)} – {formatTime(p.end_time)}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#1B6B4A]" />
                        {p.venue}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-[#E3E7DF] px-5 py-3.5 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 text-[#4A5D52]">
                    <Users className="h-3.5 w-3.5 text-[#1B6B4A]" />
                    {rsvps} RSVP{rsvps === 1 ? '' : 's'}
                  </span>
                  <span className="text-[#1B6B4A]">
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
