import { ArrowRight, Calendar, Flame, MapPin, Search, Sparkles, Trophy, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
    <div className="pb-16">
      {/* Hero */}
      <section className="border-b border-emerald-100 bg-gradient-to-b from-emerald-50 via-white to-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-semibold text-emerald-700 shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Independent Unit-Level Platform for Kerala
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Your unit&apos;s programs, circulars &amp; leaderboard in one place.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
              SSF Unit Hub gives every unit its own independent mini-website. Help students discover small unit
              programs, RSVP with one tap, never miss a circular, and earn points &amp; certificates.
            </p>

            {/* Find your unit search bar */}
            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="grid gap-2.5 sm:grid-cols-12">
                <div className="relative sm:col-span-5">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find your unit (e.g. Karimbam)..."
                    aria-label="Search units"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-4">
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    aria-label="Filter by District"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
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
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/create-unit"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                Create a Unit
                <ArrowRight className="h-4 w-4" />
              </Link>
              {units[0] && (
                <Link
                  to={`/u/${units[0].slug}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Visit {units[0].name}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 pt-8">
        {/* Live Units Grid */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">Live Units</h2>
              <p className="text-sm text-slate-600">
                Each unit is completely independent and managed by its own unit committee.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Showing {filteredUnits.length} {filteredUnits.length === 1 ? 'unit' : 'units'}
            </span>
          </div>

          {loading ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              ))}
            </div>
          ) : filteredUnits.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-medium text-slate-700">No live units match your filter yet.</p>
              <Link
                to="/create-unit"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Launch your unit on SSF Unit Hub
              </Link>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredUnits.map((unit) => (
                <Link
                  key={unit.id}
                  to={`/u/${unit.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {unit.logo_url ? (
                          <img
                            src={unit.logo_url}
                            alt={unit.name}
                            className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
                          />
                        ) : (
                          <div
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-extrabold text-white"
                            style={{ backgroundColor: unit.theme_colour || '#059669' }}
                          >
                            {unit.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-emerald-700">
                            {unit.name}
                          </h3>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <MapPin className="h-3 w-3" />
                            {unit.district}
                            {unit.division ? ` · ${unit.division}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        <Flame className="h-3 w-3" />
                        {unit.activity_score} pts/mo
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm text-slate-600">{unit.description}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {unit.member_count} members
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {unit.next_program_date ? `Next: ${formatDate(unit.next_program_date)}` : 'No upcoming date'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* How it works */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-xl font-extrabold text-slate-900">How it works</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              {
                step: '1',
                title: 'Find your unit',
                desc: 'Browse by district or division tag. Anyone can view upcoming programs, circulars, and photos without logging in.',
              },
              {
                step: '2',
                title: 'Join & RSVP in one tap',
                desc: 'Create an account, request to join your unit, and tap "I\'m Coming" on programs to reserve your seat.',
              },
              {
                step: '3',
                title: 'Attend & earn points',
                desc: 'Unit admins confirm attendance (+10 pts, +5 RSVP bonus). Unlock Bronze, Silver & Gold certificates.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-3 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Top active units this month */}
        {topActiveUnits.length > 0 && (
          <section>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <h2 className="text-xl font-extrabold text-slate-900">Top Active Units This Month</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {topActiveUnits.map((u, idx) => (
                <Link
                  key={u.id}
                  to={`/u/${u.slug}`}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-300"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-sm font-extrabold text-amber-700">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.district}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-emerald-700">{u.activity_score} pts</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* CTA Banner */}
        <section className="rounded-3xl bg-emerald-700 px-6 py-8 text-white shadow-sm sm:flex sm:items-center sm:justify-between sm:px-10">
          <div>
            <h2 className="text-xl font-extrabold sm:text-2xl">Ready to bring your unit online?</h2>
            <p className="mt-1 text-sm text-emerald-100">
              Submit your unit details in 2 minutes. Once approved, you become its Unit Admin.
            </p>
          </div>
          <Link
            to="/create-unit"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-800 shadow-sm hover:bg-emerald-50 sm:mt-0"
          >
            Create a Unit
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}
