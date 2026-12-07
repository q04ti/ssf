import { Building2, Info, Search } from 'lucide-react';
import { HeroSurface, IconTile, StripeBand } from '../components/Assets';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SiteLogo } from '../components/SiteLogo';
import { StatTilesSkeleton, UnitCardsSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorNotice } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate } from '../lib/levels';
import { ui } from '../lib/ui';
import { KERALA_DISTRICTS, type UnitSummary } from '../types';

const TRENDING_LIMIT = 10;

export function HomePage() {
  const { user, hasUnit, activeUnit } = useAuth();
  const [units, setUnits] = useState<UnitSummary[]>([]);
  const [trending, setTrending] = useState<Map<string, { rank: number; programs_30d: number; points_30d: number }>>(new Map());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('All');
  const [divisionQuery, setDivisionQuery] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await api.getPublicUnits();
      setUnits(list);
      const ranked = await api.getTrendingUnits();
      setTrending(new Map(ranked.map((r, i) => [r.unit_id, { rank: i, programs_30d: r.programs_30d, points_30d: r.points_30d }])));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load units right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHome();
  }, [loadHome]);

  const totalMembers = useMemo(
    () => units.reduce((sum, u) => sum + (u.member_count || 0), 0),
    [units]
  );

  const districtsCovered = useMemo(
    () => new Set(units.map((u) => u.district).filter(Boolean)).size,
    [units]
  );

  const isFiltering =
    query.trim() !== '' || district !== 'All' || divisionQuery.trim() !== '';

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

  // Units arrive ranked by activity (most active first). Show the top 10 by
  // default; any search or filter looks through every unit.
  // When the 30-day trending RPC is available it decides the order; otherwise the
  // existing order is kept.
  const rankedUnits = useMemo(() => {
    if (trending.size === 0) return units;
    return [...units].sort(
      (a, b) => (trending.get(a.id)?.rank ?? Infinity) - (trending.get(b.id)?.rank ?? Infinity)
    );
  }, [units, trending]);

  const shownUnits = useMemo(
    () => (isFiltering ? filteredUnits : rankedUnits.slice(0, TRENDING_LIMIT)),
    [isFiltering, filteredUnits, rankedUnits]
  );

  const topUnits = useMemo(() => rankedUnits.slice(0, 3), [rankedUnits]);

  return (
    <main className="pb-20">
      {/* Platform Hero */}
      <section>
        <HeroSurface>
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:pb-24 sm:pt-24">
          {loadError ? (
            <ErrorNotice message={loadError} onRetry={() => void loadHome()} />
          ) : (
            <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <SiteLogo size="lg" />
                <StripeBand className="mt-6" />
                <p className={`${ui.eyebrow} mt-4`}>
                  Sunni Students Federation, Kerala
                </p>
                <h1 className="mt-3 break-words text-[40px] font-bold leading-[1.05] tracking-tight text-ssf-ink sm:text-6xl">
                  SSF Unit Hub for Kerala
                </h1>
                <p className="mt-4 max-w-xl text-[15px] leading-[1.65] text-ssf-muted sm:text-base">
                  A shared platform for SSF units across Kerala. Find your local unit to view programs,
                  circulars, and schedules, RSVP in one tap, or set up a hub for your unit committee.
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
                      <a
                        href="#units-directory"
                        className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-ssf-green hover:underline"
                      >
                        Browse Units
                      </a>
                    </>
                  ) : units.length > 0 ? (
                    <>
                      <a href="#units-directory" className={ui.btnPrimary}>
                        Browse Units
                      </a>
                      {user ? (
                        <Link to="/create-unit" className={ui.btnSecondary}>
                          Create a Unit
                        </Link>
                      ) : (
                        <>
                          <Link to="/auth/signup" className={ui.btnSecondary}>
                            Sign up
                          </Link>
                          <Link
                            to="/create-unit"
                            className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-ssf-green hover:underline"
                          >
                            Create a Unit
                          </Link>
                        </>
                      )}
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

                {loading ? (
                  <StatTilesSkeleton
                    count={3}
                    variant="plain"
                    className="mt-12 border-t border-ssf-border pt-6"
                  />
                ) : units.length > 0 && (
                  <dl className="mt-12 grid grid-cols-3 gap-4 border-t border-ssf-border pt-6">
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">Active units</dt>
                      <dd className="mt-1 text-2xl font-bold tabular-nums text-ssf-green sm:text-3xl">
                        {units.length}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">Total members</dt>
                      <dd className="mt-1 text-2xl font-bold tabular-nums text-ssf-green sm:text-3xl">
                        {totalMembers}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">Districts represented</dt>
                      <dd className="mt-1 text-2xl font-bold tabular-nums text-ssf-green sm:text-3xl">
                        {districtsCovered}
                      </dd>
                    </div>
                  </dl>
                )}

                {loading ? (
                  <div className="mt-6 space-y-2 sm:hidden" aria-hidden="true">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-[58px] animate-pulse rounded-xl border border-ssf-border bg-ssf-subtle" />
                    ))}
                  </div>
                ) : topUnits.length > 0 && (
                  <div className="mt-6 sm:hidden">
                    <p className={ui.eyebrow}>Most active units</p>
                    <ul className="mt-2 space-y-2">
                      {topUnits.map((unit) => (
                        <li key={unit.id}>
                          <Link
                            to={`/u/${unit.slug}`}
                            className="group flex min-h-[44px] items-center justify-between gap-3 rounded-xl border border-ssf-border bg-white px-3.5 py-2.5 transition-colors hover:border-ssf-blue"
                          >
                            <span className="min-w-0">
                              <span className="block break-words text-sm font-bold text-ssf-ink group-hover:text-ssf-blue">
                                {unit.name}
                              </span>
                              <span className="block text-xs font-medium text-ssf-muted">{unit.district}</span>
                            </span>
                            <span className="shrink-0 text-xs font-semibold tabular-nums text-ssf-green">
                              {trending.has(unit.id)
                                ? `${trending.get(unit.id)!.programs_30d} programs · ${trending.get(unit.id)!.points_30d} pts (30d)`
                                : `${unit.activity_score} pts this month`}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right column: Generic Platform How-It-Works Card */}
              <div className="relative lg:col-span-5">
                <div className={`${ui.panel} relative`}>
                  <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink">
                    <IconTile icon={Info} tone="blue" />
                    {units.length === 0 ? 'Set up your unit committee hub' : 'How unit hubs work'}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ssf-muted">
                    Every SSF unit runs its own independent page. District and division serve only as directory filters.
                  </p>
                  <ul className="mt-4 space-y-2.5 text-sm text-ssf-ink [&>li]:border-t [&>li]:border-ssf-divider [&>li]:pt-2.5">
                    <li>Browse public schedules, circulars, and member achievements across units without logging in.</li>
                    <li>Sign up and request to join your local unit so your committee can approve your membership.</li>
                    <li>Committee admins publish programs, confirm attendance, and award points inside their own unit.</li>
                  </ul>
                  {!hasUnit && (
                    <div className="mt-5">
                      <Link to="/create-unit" className={`${ui.btnPrimary} w-full`}>
                        Create a Unit
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
        </HeroSurface>
      </section>

      {/* Units Directory */}
      <div className="mx-auto max-w-6xl space-y-20 px-4 pt-4">
        <section id="units-directory" className="scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-3 text-2xl font-bold text-ssf-ink sm:text-3xl"><IconTile icon={Building2} />Find Your SSF Unit</h2>
              <p className="mt-1 text-[15px] text-ssf-muted">
                {isFiltering
                  ? "Filter by district or division to open a unit's page."
                  : 'Top 10 most active units (last 30 days) first. Search to find any unit by name, district or division.'}
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-ssf-muted">
              Showing {shownUnits.length} {shownUnits.length === 1 ? 'unit' : 'units'}
            </span>
          </div>

          {units.length > 0 && (
            <div className="mt-6 grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="home-search" className={ui.label}>
                  Unit Name
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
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
            <UnitCardsSkeleton count={4} />
          ) : loadError ? (
            <div className="mt-6">
              <ErrorNotice message={loadError} onRetry={() => void loadHome()} />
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
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {shownUnits.map((unit) => (
                <Link
                  key={unit.id}
                  to={`/u/${unit.slug}`}
                  className="group flex flex-col justify-between gap-4 rounded-2xl border border-ssf-border bg-white p-5 transition-colors hover:border-ssf-blue"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-bold text-ssf-ink group-hover:text-ssf-blue">{unit.name}</h3>
                      <p className="mt-0.5 text-xs font-medium text-ssf-muted">
                        {unit.district}
                        {unit.division ? `, ${unit.division}` : ''}
                      </p>
                      <p className="mt-1.5 line-clamp-2 break-words text-sm text-ssf-muted">
                        {unit.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-ssf-divider pt-3 text-xs text-ssf-muted">
                    <span className="font-semibold tabular-nums text-ssf-green">
                      {unit.activity_score} pts this month
                    </span>
                    <span className="tabular-nums">
                      {unit.member_count} {unit.member_count === 1 ? 'member' : 'members'}
                    </span>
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
          <div className="rounded-2xl border border-ssf-border bg-white px-6 py-10 sm:flex sm:items-center sm:justify-between sm:px-10">
            <div>
              <h2 className="text-2xl font-bold text-ssf-ink">
                Want a hub for your own SSF unit?
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-ssf-muted">
                Set up your unit page in minutes. Every unit keeps complete control over its own programs, notices,
                and members.
              </p>
            </div>
            <Link
              to="/create-unit"
              className={`${ui.btnPrimary} mt-5 shrink-0 sm:mt-0`}
            >
              Create a Unit
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
