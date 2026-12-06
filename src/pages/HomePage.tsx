import { Calendar, Clock, FileText, MapPin, Search, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../components/LevelBadge';
import { EmptyState, ErrorNotice } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate, formatTime, isPastProgram } from '../lib/levels';
import { ui } from '../lib/ui';
import {
  KERALA_DISTRICTS,
  type Circular,
  type LeaderboardEntry,
  type Program,
  type ProgramAttendeePublic,
  type UnitSummary,
  type UnitUpdate,
} from '../types';

export function HomePage() {
  const { user, hasUnit, activeUnit } = useAuth();
  const [units, setUnits] = useState<UnitSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('All');
  const [divisionQuery, setDivisionQuery] = useState('');

  const [featuredPrograms, setFeaturedPrograms] = useState<Program[]>([]);
  const [featuredCirculars, setFeaturedCirculars] = useState<Circular[]>([]);
  const [featuredUpdates, setFeaturedUpdates] = useState<UnitUpdate[]>([]);
  const [featuredLeaderboard, setFeaturedLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [nextAttendees, setNextAttendees] = useState<ProgramAttendeePublic[]>([]);

  const loadHome = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await api.getPublicUnits();
      setUnits(list);

      const primary = list[0];
      if (primary) {
        const [progs, circs, upds, lb] = await Promise.all([
          api.getProgramsForUnit(primary.id),
          api.getCircularsForUnit(primary.id),
          api.getUpdatesForUnit(primary.id),
          api.getLeaderboard(primary.id, 'month'),
        ]);
        setFeaturedPrograms(progs);
        setFeaturedCirculars(circs);
        setFeaturedUpdates(upds);
        setFeaturedLeaderboard(lb);

        const nextProg = progs.find((p) => !isPastProgram(p)) || progs[0];
        if (nextProg) {
          const attendees = await api.getProgramAttendeesPublic(nextProg.id);
          setNextAttendees(attendees);
        } else {
          setNextAttendees([]);
        }
      } else {
        setFeaturedPrograms([]);
        setFeaturedCirculars([]);
        setFeaturedUpdates([]);
        setFeaturedLeaderboard([]);
        setNextAttendees([]);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load units right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHome();
  }, [loadHome]);

  const featuredUnit = units[0] || null;

  const upcomingPrograms = useMemo(
    () => featuredPrograms.filter((p) => !isPastProgram(p)),
    [featuredPrograms]
  );

  const nextProgram = upcomingPrograms[0] || featuredPrograms[0] || null;

  const pastPrograms = useMemo(
    () => featuredPrograms.filter((p) => isPastProgram(p)).slice(0, 3),
    [featuredPrograms]
  );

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

  return (
    <main className="bg-white pb-20">
      {/* Hero */}
      <section className="border-b border-[#E7ECE8] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          {loadError ? (
            <ErrorNotice message={loadError} onRetry={() => void loadHome()} />
          ) : (
            <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1B4D3E]">
                  Sunni Students Federation, Kerala
                </p>
                <h1 className="font-display mt-3 break-words text-[30px] font-extrabold leading-[1.15] tracking-tight text-[#111A14] sm:text-[44px]">
                  {featuredUnit ? `${featuredUnit.name} and SSF Unit Hubs` : 'SSF Unit Hub for Kerala'}
                </h1>
                <p className="mt-4 max-w-xl text-[15px] leading-[1.65] text-[#4E5D53] sm:text-base">
                  A shared platform for autonomous SSF units in Kerala to publish small study circles, programs, and
                  official notices, collect RSVPs, and keep verified attendance records.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {hasUnit && activeUnit ? (
                    <>
                      <Link to="/dashboard" className={ui.btnPrimary}>
                        Go to My Dashboard
                      </Link>
                      {activeUnit.status === 'approved' && (
                        <Link to={`/u/${activeUnit.slug}`} className={ui.btnSecondary}>
                          Open {activeUnit.name}
                        </Link>
                      )}
                      <a href="#units-directory" className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[#1B4D3E] hover:underline">
                        Browse Units
                      </a>
                    </>
                  ) : featuredUnit ? (
                    <>
                      <Link to={`/u/${featuredUnit.slug}`} className={ui.btnPrimary}>
                        Open {featuredUnit.name}
                      </Link>
                      <a href="#units-directory" className={ui.btnSecondary}>
                        Browse Units
                      </a>
                      <Link
                        to="/create-unit"
                        className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[#1B4D3E] hover:underline"
                      >
                        Create a Unit
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link to={user ? '/create-unit' : '/auth/signup'} className={ui.btnPrimary}>
                        {user ? 'Create a Unit' : 'Sign up to get started'}
                      </Link>
                      {user ? (
                        <Link to="/dashboard" className={ui.btnSecondary}>
                          My Dashboard
                        </Link>
                      ) : (
                        <Link to="/auth/login" className={ui.btnSecondary}>
                          Log in
                        </Link>
                      )}
                    </>
                  )}
                </div>

                {featuredUnit && (
                  <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-[#E7ECE8] pt-6">
                    <div>
                      <dt className="text-xs font-medium text-[#4E5D53]">Members in {featuredUnit.name}</dt>
                      <dd className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#1B4D3E] sm:text-3xl">
                        {featuredUnit.member_count}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#4E5D53]">Upcoming programs</dt>
                      <dd className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#1B4D3E] sm:text-3xl">
                        {upcomingPrograms.length}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#4E5D53]">Verified points</dt>
                      <dd className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#1B4D3E] sm:text-3xl">
                        {featuredUnit.total_points}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {/* Right column: Next Program Spotlight OR Honest Setup Guide */}
              <div className="lg:col-span-5">
                {loading ? (
                  <div className="h-72 rounded-[12px] border border-[#E7ECE8] bg-[#F7F9F7]" aria-busy="true" />
                ) : featuredUnit && nextProgram ? (
                  <article className="overflow-hidden rounded-[12px] border border-[#DCE3DD] bg-white">
                    <div className="flex items-center justify-between bg-[#1B4D3E] px-5 py-3 text-xs font-semibold text-white">
                      <span>Up Next at {featuredUnit.name}</span>
                      <span>{nextProgram.category}</span>
                    </div>
                    <div className="p-6">
                      <h2 className="font-display break-words text-xl font-extrabold text-[#111A14]">
                        {nextProgram.title}
                      </h2>
                      <p className="mt-2 break-words text-sm leading-relaxed text-[#4E5D53]">
                        {nextProgram.description}
                      </p>

                      <div className="mt-4 space-y-2 border-t border-[#E7ECE8] pt-4 text-xs text-[#4E5D53]">
                        <p className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                          <span className="font-semibold text-[#111A14]">{formatDate(nextProgram.date)}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                          <span>
                            {formatTime(nextProgram.start_time)} to {formatTime(nextProgram.end_time)}
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1B4D3E]" aria-hidden="true" />
                          <span className="break-words">{nextProgram.venue}</span>
                        </p>
                      </div>

                      {nextAttendees.length > 0 && (
                        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-[#E7ECE8] pt-4">
                          <span className="text-xs font-medium text-[#4E5D53]">Going:</span>
                          {nextAttendees.slice(0, 6).map((a) => (
                            <span
                              key={a.user_id}
                              className="rounded-full border border-[#DCE3DD] bg-[#F7F9F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#111A14]"
                            >
                              {a.first_name}
                            </span>
                          ))}
                          {nextAttendees.length > 6 && (
                            <span className="text-xs font-medium text-[#4E5D53]">
                              +{nextAttendees.length - 6} more
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-5">
                        <Link
                          to={`/u/${featuredUnit.slug}/programs/${nextProgram.id}`}
                          className={`${ui.btnPrimary} w-full`}
                        >
                          View Program and RSVP
                        </Link>
                      </div>
                    </div>
                  </article>
                ) : featuredUnit ? (
                  <EmptyState
                    title={`No programs posted at ${featuredUnit.name} yet`}
                    description="When the unit committee publishes its next program, the date, venue, and RSVP button will appear here."
                    action={
                      <Link to={`/u/${featuredUnit.slug}`} className={ui.btnSecondary}>
                        Visit {featuredUnit.name}
                      </Link>
                    }
                  />
                ) : (
                  <div className={`${ui.panel} p-6`}>
                    <h2 className="font-display text-lg font-extrabold text-[#111A14]">
                      Set up your unit committee hub
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#4E5D53]">
                      Each unit manages its own page independently.
                    </p>
                    <ul className="mt-4 space-y-3 border-t border-[#E7ECE8] pt-4 text-sm text-[#111A14]">
                      <li>Create a personal account and sign in.</li>
                      <li>Register your unit name, district, and division.</li>
                      <li>Add programs, publish circulars, approve members, and mark attendance.</li>
                    </ul>
                    <div className="mt-5 border-t border-[#E7ECE8] pt-4">
                      <Link to="/create-unit" className={`${ui.btnPrimary} w-full`}>
                        Create a Unit
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-16 px-4 pt-12">
        {/* Live Featured Unit Activity (only shown when at least one real unit exists) */}
        {featuredUnit && (
          <section className="grid gap-12 lg:grid-cols-12">
            {/* Left column */}
            <div className="space-y-12 lg:col-span-7">
              <div>
                <div className={`flex items-center justify-between ${ui.sectionHeader}`}>
                  <h2 className="font-display text-2xl font-extrabold text-[#111A14]">
                    Upcoming at {featuredUnit.name}
                  </h2>
                  <Link
                    to={`/u/${featuredUnit.slug}/calendar`}
                    className="text-xs font-semibold text-[#1B4D3E] hover:underline"
                  >
                    Full calendar
                  </Link>
                </div>

                {upcomingPrograms.length === 0 ? (
                  <p className="mt-4 text-sm text-[#4E5D53]">No upcoming programs posted yet.</p>
                ) : (
                  <div className={ui.dividerList}>
                    {upcomingPrograms.map((p) => (
                      <Link
                        key={p.id}
                        to={`/u/${featuredUnit.slug}/programs/${p.id}`}
                        className="flex flex-col justify-between gap-3 py-4 transition-colors hover:bg-[#F7F9F7] sm:flex-row sm:items-center sm:px-2"
                      >
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
                            {p.category}
                          </span>
                          <h3 className="mt-0.5 break-words text-base font-bold text-[#111A14]">{p.title}</h3>
                          <p className="mt-1 text-xs text-[#4E5D53]">
                            {formatDate(p.date)}, {formatTime(p.start_time)} at {p.venue}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-[#4E5D53]">
                            <Users className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
                            {p.rsvp_count ?? 0} going
                          </span>
                          <span className="text-xs font-bold text-[#1B4D3E]">RSVP</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {pastPrograms.length > 0 && (
                <div>
                  <div className={ui.sectionHeader}>
                    <h2 className="font-display text-2xl font-extrabold text-[#111A14]">Recent Gatherings</h2>
                  </div>
                  <div className={ui.dividerList}>
                    {pastPrograms.map((p) => (
                      <Link
                        key={p.id}
                        to={`/u/${featuredUnit.slug}/programs/${p.id}`}
                        className="block py-4 transition-colors hover:bg-[#F7F9F7] sm:px-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#1B4D3E]">{formatDate(p.date)}</span>
                          <span className="text-[#4E5D53]">{p.venue}</span>
                        </div>
                        <h3 className="mt-1 break-words text-base font-bold text-[#111A14]">{p.title}</h3>
                        <p className="mt-1 break-words text-sm leading-relaxed text-[#4E5D53]">
                          {p.description}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right column */}
            <div className="space-y-10 lg:col-span-5">
              <div>
                <div className={`flex items-center justify-between ${ui.sectionHeader}`}>
                  <h2 className="font-display text-xl font-extrabold text-[#111A14]">Latest Circulars</h2>
                  <Link
                    to={`/u/${featuredUnit.slug}/circulars`}
                    className="text-xs font-semibold text-[#1B4D3E] hover:underline"
                  >
                    All notices
                  </Link>
                </div>
                {featuredCirculars.length === 0 ? (
                  <p className="mt-4 text-sm text-[#4E5D53]">No circulars published yet.</p>
                ) : (
                  <div className={ui.dividerList}>
                    {featuredCirculars.slice(0, 3).map((c) => (
                      <Link
                        key={c.id}
                        to={`/u/${featuredUnit.slug}/circulars`}
                        className="block py-4 transition-colors hover:bg-[#F7F9F7] sm:px-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[#1B4D3E]">
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            {c.category}
                          </span>
                          <span className="text-[#4E5D53]">{formatDate(c.published_at)}</span>
                        </div>
                        <h3 className="mt-1.5 break-words text-sm font-bold text-[#111A14]">{c.title}</h3>
                        <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-[#4E5D53]">
                          {c.body}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {featuredUpdates[0] && (
                <div className={`${ui.panel} p-5`}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1B4D3E]">
                    Unit Recognition
                  </p>
                  <h3 className="mt-1.5 break-words text-base font-bold text-[#111A14]">
                    {featuredUpdates[0].title}
                  </h3>
                  <p className="mt-1 break-words text-sm leading-relaxed text-[#4E5D53]">
                    {featuredUpdates[0].body}
                  </p>
                </div>
              )}

              <div>
                <div className={`flex items-center justify-between ${ui.sectionHeader}`}>
                  <h2 className="font-display text-xl font-extrabold text-[#111A14]">
                    Active Students This Month
                  </h2>
                  <Link
                    to={`/u/${featuredUnit.slug}/leaderboard`}
                    className="text-xs font-semibold text-[#1B4D3E] hover:underline"
                  >
                    Full board
                  </Link>
                </div>
                {featuredLeaderboard.length === 0 ? (
                  <p className="mt-4 text-sm text-[#4E5D53]">No points recorded this month yet.</p>
                ) : (
                  <div className={ui.dividerList}>
                    {featuredLeaderboard.slice(0, 5).map((entry) => (
                      <div key={entry.user_id} className="py-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`font-display w-6 shrink-0 tabular-nums ${
                                entry.rank === 1
                                  ? 'text-lg font-extrabold text-[#1B4D3E]'
                                  : 'text-sm font-bold text-[#4E5D53]'
                              }`}
                            >
                              #{entry.rank}
                            </span>
                            <div className="flex min-w-0 flex-wrap items-center gap-2">
                              <span
                                className={`truncate text-[#111A14] ${
                                  entry.rank === 1 ? 'text-base font-extrabold' : 'text-sm font-semibold'
                                }`}
                              >
                                {entry.display_name}
                              </span>
                              <LevelBadge level={entry.level} />
                            </div>
                          </div>
                          <span className="font-display shrink-0 text-sm font-extrabold tabular-nums text-[#1B4D3E]">
                            {entry.points} pts
                          </span>
                        </div>
                        {entry.badges.length > 0 && entry.rank <= 2 && (
                          <div className="mt-2 flex flex-wrap gap-1.5 pl-9">
                            {entry.badges.slice(0, 3).map((b) => (
                              <AchievementBadge key={b} name={b} />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Units Directory */}
        <section id="units-directory" className={featuredUnit ? 'border-t border-[#E7ECE8] pt-12' : ''}>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[26px] font-extrabold text-[#111A14]">Find Your SSF Unit</h2>
              <p className="mt-1 text-[15px] text-[#4E5D53]">
                Every unit operates autonomously. Filter by district or division to open your unit&apos;s hub.
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#4E5D53]">
              Showing {filteredUnits.length} {filteredUnits.length === 1 ? 'unit' : 'units'}
            </span>
          </div>

          {units.length > 0 && (
            <div className="mt-6 grid gap-3 border-b border-[#E7ECE8] pb-6 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="home-search" className={ui.label}>
                  Unit Name
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
                  <input
                    id="home-search"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by unit name"
                    className={`${ui.input} pl-9`}
                  />
                </div>
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="home-district" className={ui.label}>
                  District
                </label>
                <select
                  id="home-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className={ui.input}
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
                <label htmlFor="home-division" className={ui.label}>
                  Division
                </label>
                <input
                  id="home-division"
                  type="text"
                  value={divisionQuery}
                  onChange={(e) => setDivisionQuery(e.target.value)}
                  placeholder="Division"
                  className={ui.input}
                />
              </div>
            </div>
          )}

          {loading ? (
            <div className="mt-6 space-y-3" aria-busy="true">
              <div className="h-24 rounded-[12px] bg-[#F7F9F7]" />
              <div className="h-24 rounded-[12px] bg-[#F7F9F7]" />
            </div>
          ) : units.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No units registered yet"
                description="There are no SSF units published yet. Sign up with your email and create a unit to open the first hub."
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    {!user && (
                      <Link to="/auth/signup" className={ui.btnSecondary}>
                        Sign up
                      </Link>
                    )}
                    <Link to="/create-unit" className={ui.btnPrimary}>
                      Create the first unit
                    </Link>
                  </div>
                }
              />
            </div>
          ) : filteredUnits.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No units match your filter"
                description="Clear your search text or choose All Districts to view registered units."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setDistrict('All');
                      setDivisionQuery('');
                    }}
                    className={ui.btnSecondary}
                  >
                    Reset filters
                  </button>
                }
              />
            </div>
          ) : (
            <div className={ui.dividerList}>
              {filteredUnits.map((unit) => (
                <Link
                  key={unit.id}
                  to={`/u/${unit.slug}`}
                  className="flex flex-col justify-between gap-4 py-5 transition-colors hover:bg-[#F7F9F7] sm:flex-row sm:items-center sm:px-3"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    {unit.logo_url ? (
                      <img
                        src={unit.logo_url}
                        alt={`${unit.name} logo`}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-[10px] border border-[#DCE3DD] object-cover"
                      />
                    ) : (
                      <div className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-[#1B4D3E] text-sm font-extrabold text-white">
                        {unit.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-bold text-[#111A14]">{unit.name}</h3>
                      <p className="mt-0.5 text-xs font-medium text-[#4E5D53]">
                        {unit.district}
                        {unit.division ? `, ${unit.division}` : ''}
                      </p>
                      <p className="mt-1.5 line-clamp-2 break-words text-sm text-[#4E5D53]">
                        {unit.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-5 text-xs text-[#4E5D53] sm:flex-col sm:items-end sm:gap-1">
                    <span className="font-semibold tabular-nums text-[#1B4D3E]">
                      {unit.activity_score} pts this month
                    </span>
                    <span className="tabular-nums">{unit.member_count} members</span>
                    <span>
                      {unit.next_program_date ? `Next: ${formatDate(unit.next_program_date)}` : 'No upcoming date'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Unit Registration Invitation when units exist and visitor/member has no unit */}
        {units.length > 0 && !hasUnit && (
          <footer className="rounded-[12px] bg-[#1B4D3E] px-6 py-8 text-white sm:flex sm:items-center sm:justify-between sm:px-10">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-white">
                Want a hub for your own SSF unit?
              </h2>
              <p className="mt-1.5 text-sm text-white/85">
                Set up your unit page in minutes. Every unit keeps complete control over its own programs, notices,
                and members.
              </p>
            </div>
            <Link
              to="/create-unit"
              className="mt-5 inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[10px] bg-white px-6 py-2.5 text-sm font-bold text-[#1B4D3E] transition-colors hover:bg-[#F7F9F7] sm:mt-0"
            >
              Create a Unit →
            </Link>
          </footer>
        )}
      </div>
    </main>
  );
}
