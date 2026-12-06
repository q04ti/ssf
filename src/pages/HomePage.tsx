import { ArrowRight, Calendar, Flame, MapPin, Search, Sparkles, Trophy, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CardCornerMotif, HeroAbstractArt } from '../components/AbstractArt';
import { api } from '../lib/api';
import { formatDate } from '../lib/levels';
import { KERALA_DISTRICTS, type UnitSummary } from '../types';

export function HomePage() {
  const [units, setUnits] = useState<UnitSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('All');
  const [divisionQuery, setDivisionQuery] = useState('');

  useEffect(() => {
    api
      .getPublicUnits()
      .then(setUnits)
      .finally(() => setLoading(false));
  }, []);

  const filteredUnits = useMemo(() => {
    const q = query.trim().toLowerCase();
    const divQ = divisionQuery.trim().toLowerCase();
    return units.filter((u) => {
      if (district !== 'All' && u.district !== district) return false;
      if (divQ && !u.division.toLowerCase().includes(divQ)) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.district.toLowerCase().includes(q) &&
        !u.division.toLowerCase().includes(q) &&
        !u.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [units, query, district, divisionQuery]);

  const topActiveUnits = useMemo(() => {
    return [...units].sort((a, b) => b.activity_score - a.activity_score).slice(0, 3);
  }, [units]);

  return (
    <div className="bg-[#ECF1E2] pb-20">
      {/* Hero */}
      <section className="border-b border-[#D6DFC8] bg-[#ECF1E2]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Hero Abstract Geometric Art — stacks above on mobile, right on desktop */}
            <div className="order-1 mx-auto w-full max-w-[300px] sm:max-w-[380px] lg:order-2 lg:col-span-5 lg:max-w-none">
              <HeroAbstractArt className="h-auto w-full" />
            </div>

            <div className="order-2 lg:order-1 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B6C89F] bg-[#DCE5CD] px-3.5 py-1 text-xs font-semibold text-[#245330]">
                <Sparkles className="h-3.5 w-3.5 text-[#6B9436]" />
                Independent Unit-Level Platform for Kerala
              </span>
              <h1 className="font-display mt-5 text-3xl font-extrabold leading-[1.06] tracking-tight text-[#245330] sm:text-5xl">
                Together for a more active unit.
              </h1>
              <p className="font-display mt-2 text-lg font-bold text-[#6B9436] sm:text-xl">
                Programs, circulars &amp; leaderboard in one place
              </p>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#465F4C] sm:text-lg">
                SSF Unit Hub gives every unit its own independent mini-website. Help students discover small unit
                programs, RSVP with one tap, never miss a circular, and earn points &amp; certificates.
              </p>

              {/* Find your unit search bar */}
              <div className="mt-7 rounded-[20px] border border-[#D6DFC8] bg-white p-3">
                <div className="grid gap-2.5 sm:grid-cols-12">
                  <div className="relative sm:col-span-5">
                    <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#465F4C]" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Find your unit (e.g. Karimbam)..."
                      aria-label="Search units"
                      className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] py-2.5 pl-9 pr-3 text-sm text-[#1B3B24] outline-none placeholder:text-[#465F4C]/70 focus:border-[#356E3E] focus:bg-white"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      aria-label="Filter by District"
                      className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] px-3 py-2.5 text-sm text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
                    >
                      <option value="All">All Districts (Tag Filter)</option>
                      {KERALA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={divisionQuery}
                      onChange={(e) => setDivisionQuery(e.target.value)}
                      placeholder="Division / Sector..."
                      aria-label="Filter by Division"
                      className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] px-3 py-2.5 text-sm text-[#1B3B24] outline-none placeholder:text-[#465F4C]/70 focus:border-[#356E3E] focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/create-unit"
                  className="inline-flex items-center gap-2 rounded-full bg-[#245330] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#356E3E]"
                >
                  Create a Unit
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {units[0] && (
                  <Link
                    to={`/u/${units[0].slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-[#DCE5CD] px-5 py-3 text-sm font-semibold text-[#245330] transition hover:bg-[#B6C89F]/70"
                  >
                    Visit {units[0].name}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-16 px-4 pt-12">
        {/* Live Units Grid */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#245330] sm:text-3xl">Live Units</h2>
              <p className="mt-1 text-sm text-[#465F4C]">
                Each unit is completely independent and managed by its own unit committee.
              </p>
            </div>
            <span className="rounded-full bg-[#DCE5CD] px-3 py-1 text-xs font-semibold text-[#245330]">
              Showing {filteredUnits.length} {filteredUnits.length === 1 ? 'unit' : 'units'}
            </span>
          </div>

          {loading ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-[20px] border border-[#D6DFC8] bg-white" />
              ))}
            </div>
          ) : filteredUnits.length === 0 ? (
            <div className="mt-6 rounded-[20px] border border-[#D6DFC8] bg-white p-10 text-center">
              <p className="text-sm font-medium text-[#465F4C]">No live units match your filter yet.</p>
              <Link
                to="/create-unit"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Launch your unit on SSF Unit Hub
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredUnits.map((unit) => (
                <Link
                  key={unit.id}
                  to={`/u/${unit.slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-[#D6DFC8] bg-white p-6 transition hover:-translate-y-0.5 hover:border-[#B6C89F] hover:shadow-[0_10px_28px_rgba(15,61,46,0.06)]"
                >
                  <CardCornerMotif className="pointer-events-none absolute right-4 top-4 h-7 w-7 opacity-80" />

                  <div className="pr-8">
                    <div className="flex items-center gap-3.5">
                      {unit.logo_url ? (
                        <img
                          src={unit.logo_url}
                          alt={unit.name}
                          className="h-12 w-12 rounded-2xl border border-[#D6DFC8] object-cover"
                        />
                      ) : (
                        <div className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#245330] text-base font-bold text-[#ECF1E2]">
                          {unit.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-[#1B3B24] group-hover:text-[#356E3E]">
                          {unit.name}
                        </h3>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#465F4C]">
                          <MapPin className="h-3 w-3 text-[#7DA343]" />
                          {unit.district}
                          {unit.division ? ` · ${unit.division}` : ''}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-[#465F4C]">{unit.description}</p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#D6DFC8] pt-4 text-xs font-medium text-[#465F4C]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#356E3E]" />
                      {unit.member_count} members
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DCE5CD]/70 px-2.5 py-0.5 font-semibold text-[#245330]">
                      <Flame className="h-3 w-3 text-[#7DA343]" />
                      {unit.activity_score} pts/mo
                    </span>
                    <span className="inline-flex w-full items-center gap-1 pt-1 text-[11px] text-[#465F4C]">
                      <Calendar className="h-3.5 w-3.5 text-[#356E3E]" />
                      {unit.next_program_date ? `Next: ${formatDate(unit.next_program_date)}` : 'No upcoming date'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* How it works */}
        <section className="rounded-[24px] border border-[#D6DFC8] bg-white p-6 sm:p-10">
          <h2 className="font-display text-2xl font-bold text-[#245330]">How it works</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Find your unit',
                desc: 'Browse by district or division tag. Anyone can view upcoming programs, circulars, and photos without logging in.',
              },
              {
                step: '02',
                title: 'Join & RSVP in one tap',
                desc: 'Create an account, request to join your unit, and tap "I\'m Coming" on programs to reserve your seat.',
              },
              {
                step: '03',
                title: 'Attend & earn points',
                desc: 'Unit admins confirm attendance (+10 pts, +5 RSVP bonus). Unlock Bronze, Silver & Gold certificates.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-[18px] border border-[#D6DFC8] bg-[#ECF1E2] p-6">
                <span className="font-display inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#245330] text-sm font-bold text-[#ECF1E2]">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-[#1B3B24]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#465F4C]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Top active units this month */}
        {topActiveUnits.length > 0 && (
          <section>
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-[#356E3E]" />
              <h2 className="font-display text-2xl font-bold text-[#245330]">Top Active Units This Month</h2>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {topActiveUnits.map((u, idx) => (
                <Link
                  key={u.id}
                  to={`/u/${u.slug}`}
                  className="flex items-center justify-between rounded-[18px] border border-[#D6DFC8] bg-white p-5 transition hover:border-[#B6C89F] hover:shadow-[0_8px_20px_rgba(15,61,46,0.05)]"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="font-display flex h-10 w-10 items-center justify-center rounded-full bg-[#DCE5CD] text-sm font-bold text-[#245330]">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-[#1B3B24]">{u.name}</p>
                      <p className="text-xs text-[#465F4C]">{u.district}</p>
                    </div>
                  </div>
                  <span className="font-display text-lg font-bold text-[#245330]">{u.activity_score} pts</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Footer CTA Banner */}
        <footer className="rounded-[24px] bg-[#245330] px-6 py-10 text-[#ECF1E2] sm:flex sm:items-center sm:justify-between sm:px-10">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#ECF1E2] sm:text-3xl">
              Ready to bring your unit online?
            </h2>
            <p className="mt-1.5 text-sm text-[#DCE5CD]">
              Submit your unit details in 2 minutes. Once approved, you become its Unit Admin.
            </p>
          </div>
          <Link
            to="/create-unit"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#ECF1E2] px-6 py-3 text-sm font-bold text-[#245330] transition hover:bg-[#DCE5CD] sm:mt-0"
          >
            Create a Unit
            <ArrowRight className="h-4 w-4" />
          </Link>
        </footer>
      </div>
    </div>
  );
}
