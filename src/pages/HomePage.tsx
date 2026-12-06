import { Calendar, MapPin, Search, Users } from 'lucide-react';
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
    return [...units].sort((a, b) => b.activity_score - a.activity_score).slice(0, 5);
  }, [units]);

  return (
    <div className="bg-white pb-20">
      {/* Hero with paper-cut layered composition */}
      <section className="border-b border-[#E5EAE6] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Hero paper-cut art — stacks cleanly above on 390px mobile, right on desktop */}
            <div className="order-1 mx-auto w-full max-w-[320px] sm:max-w-[380px] lg:order-2 lg:col-span-5 lg:max-w-none">
              <div className="overflow-hidden rounded-[20px] shadow-[0_16px_40px_rgba(20,40,25,0.12)]">
                <HeroAbstractArt className="h-auto w-full" />
              </div>
            </div>

            <div className="order-2 lg:order-1 lg:col-span-7">
              <h1 className="font-display text-[32px] font-extrabold leading-[1.15] tracking-tight text-[#14261B] sm:text-[44px]">
                Every SSF unit&apos;s programs, circulars, and leaderboard in one place.
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-[1.6] text-[#465F4C] sm:text-base">
                Give your unit an independent hub where students can browse upcoming programs, RSVP in one tap, read
                every circular without scrolling chat threads, and earn verified attendance points.
              </p>

              {/* Find your unit search card */}
              <div className="mt-8 rounded-[16px] border border-[#D6DFC8] bg-white p-4 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label htmlFor="home-search" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                      Unit Name
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#465F4C]" />
                      <input
                        id="home-search"
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search Karimbam..."
                        className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white py-2.5 pl-9 pr-3 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-4">
                    <label htmlFor="home-district" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                      District
                    </label>
                    <select
                      id="home-district"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3 py-2.5 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                    >
                      <option value="All">All Districts</option>
                      {KERALA_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label htmlFor="home-division" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                      Division
                    </label>
                    <input
                      id="home-division"
                      type="text"
                      value={divisionQuery}
                      onChange={(e) => setDivisionQuery(e.target.value)}
                      placeholder="Taliparamba"
                      className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white px-3 py-2.5 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/create-unit"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-[#245330] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
                >
                  Create a Unit
                </Link>
                {units[0] && (
                  <Link
                    to={`/u/${units[0].slug}`}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] border border-[#D6DFC8] bg-white px-5 py-2.5 text-sm font-semibold text-[#14261B] transition duration-150 ease-out hover:-translate-y-px hover:border-[#245330]"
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
              <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">Live Units</h2>
              <p className="mt-1 text-[15px] text-[#465F4C]">
                Each unit runs independently and is managed by its own unit committee.
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#465F4C]">
              Showing {filteredUnits.length} {filteredUnits.length === 1 ? 'unit' : 'units'}
            </span>
          </div>

          {loading ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-48 rounded-[16px] border border-[#E5EAE6] bg-[#F5F8F4]"
                  aria-hidden="true"
                />
              ))}
            </div>
          ) : filteredUnits.length === 0 ? (
            <div className="mt-6 rounded-[16px] border border-[#D6DFC8] bg-white p-10 text-center shadow-[0_1px_2px_rgba(20,40,25,0.06)]">
              <p className="text-sm font-medium text-[#465F4C]">
                No live units match your current filter. Clear a filter or register your unit below.
              </p>
              <Link
                to="/create-unit"
                className="mt-4 inline-flex min-h-[44px] items-center rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)]"
              >
                Create a Unit
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredUnits.map((unit) => (
                <Link
                  key={unit.id}
                  to={`/u/${unit.slug}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] transition duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(20,40,25,0.08),0_16px_32px_rgba(20,40,25,0.12)]"
                >
                  <CardCornerMotif className="pointer-events-none absolute right-4 top-4 h-7 w-7" />

                  <div className="pr-8">
                    <div className="flex items-center gap-3.5">
                      {unit.logo_url ? (
                        <img
                          src={unit.logo_url}
                          alt={unit.name}
                          className="h-12 w-12 rounded-[12px] border border-[#D6DFC8] object-cover"
                        />
                      ) : (
                        <div className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[#245330] text-base font-extrabold text-white">
                          {unit.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold text-[#14261B] group-hover:text-[#245330]">
                          {unit.name}
                        </h3>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#465F4C]">
                          <MapPin className="h-3 w-3 text-[#356E3E]" />
                          {unit.district}
                          {unit.division ? `, ${unit.division}` : ''}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 line-clamp-2 text-[15px] leading-relaxed text-[#465F4C]">{unit.description}</p>
                  </div>

                  <div className="mt-5 space-y-2 border-t border-[#E5EAE6] pt-4 text-xs font-medium text-[#465F4C]">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="h-3.5 w-3.5 text-[#356E3E]" />
                        {unit.member_count} members
                      </span>
                      <span className="font-semibold tabular-nums text-[#245330]">
                        {unit.activity_score} pts this month
                      </span>
                    </div>
                    <p className="flex items-center gap-1.5 text-[11px] text-[#465F4C]">
                      <Calendar className="h-3.5 w-3.5 text-[#356E3E]" />
                      {unit.next_program_date ? `Next program: ${formatDate(unit.next_program_date)}` : 'No upcoming date'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* How it works — Open two-column layout, no 3 equal icon cards, no numbered badges */}
        <section className="grid gap-8 border-t border-[#E5EAE6] pt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">How SSF Unit Hub works</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#465F4C]">
              Every unit manages its own calendar, circulars, and member attendance without relying on crowded chat
              groups.
            </p>
          </div>
          <div className="divide-y divide-[#E5EAE6] border-y border-[#E5EAE6] lg:col-span-8">
            {[
              {
                title: 'Find your unit',
                desc: 'Search by district or division tag. Visitors can browse upcoming programs, circulars, calendars, and leaderboards without signing in.',
              },
              {
                title: 'Join and RSVP in one tap',
                desc: 'Create an account, request membership in your unit, and tap "I\'m Coming" on any program to reserve your seat.',
              },
              {
                title: 'Attend and earn verified points',
                desc: 'Unit admins confirm attendance or verify your venue check-in code (+10 points, plus +5 bonus if you RSVP\'d) so rankings stay fair.',
              },
            ].map((item) => (
              <div key={item.title} className="py-5">
                <h3 className="text-lg font-bold text-[#14261B]">{item.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#465F4C]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Top active units this month — Clean open list with tabular numbers */}
        {topActiveUnits.length > 0 && (
          <section className="border-t border-[#E5EAE6] pt-12">
            <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">Top Active Units This Month</h2>
            <div className="mt-6 overflow-hidden rounded-[16px] border border-[#D6DFC8] bg-white shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
              <div className="divide-y divide-[#E5EAE6]">
                {topActiveUnits.map((u, idx) => (
                  <Link
                    key={u.id}
                    to={`/u/${u.slug}`}
                    className="flex items-center justify-between px-6 py-4 transition duration-150 hover:bg-[#F5F8F4]"
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`font-display w-8 tabular-nums ${
                          idx === 0 ? 'text-2xl font-extrabold text-[#245330]' : 'text-base font-bold text-[#465F4C]'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <p className={`font-bold text-[#14261B] ${idx === 0 ? 'text-lg' : 'text-base'}`}>{u.name}</p>
                        <p className="text-xs text-[#465F4C]">
                          {u.district}
                          {u.division ? `, ${u.division}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-display text-lg font-extrabold tabular-nums text-[#245330]">
                      {u.activity_score} pts
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Deep Green Footer CTA */}
        <footer className="rounded-[20px] bg-[#245330] px-6 py-10 text-white shadow-[0_16px_40px_rgba(20,40,25,0.12)] sm:flex sm:items-center sm:justify-between sm:px-10">
          <div>
            <h2 className="font-display text-[28px] font-extrabold text-white">
              Ready to bring your unit online?
            </h2>
            <p className="mt-1.5 text-[15px] text-white/85">
              Submit your unit details in two minutes. Once approved, you become its first Unit Admin.
            </p>
          </div>
          <Link
            to="/create-unit"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-white px-6 py-3 text-sm font-bold text-[#245330] transition duration-150 ease-out hover:-translate-y-px sm:mt-0"
          >
            Create a Unit →
          </Link>
        </footer>
      </div>
    </div>
  );
}
