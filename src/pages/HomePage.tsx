import { Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorNotice } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate } from '../lib/levels';
import { ui } from '../lib/ui';
import { DotGrid, GreenBlobs, GrainRibbon, PixelDaisy, Star, Sun, Waves } from '../components/Motifs';
import { KERALA_DISTRICTS, type UnitSummary } from '../types';

export function HomePage() {
  const { user, hasUnit, activeUnit } = useAuth();
  const [units, setUnits] = useState<UnitSummary[]>([]);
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
    <main className="pb-20">
      {/* Platform Hero */}
      <section className="relative overflow-hidden border-b border-ssf-border bg-ssf-cream">
        <GreenBlobs className="absolute -left-32 -top-20 h-[26rem] w-[40rem] opacity-50" />
        <GrainRibbon className="absolute inset-x-0 bottom-0 h-40 w-full opacity-30 sm:h-52 sm:opacity-40" />
        <Sun className="absolute -left-6 bottom-0 hidden h-24 w-44 opacity-90 md:block" />
        <Waves className="absolute bottom-10 left-1/2 hidden h-6 w-32 opacity-80 md:block" />
        <Star className="absolute left-[46%] top-10 hidden h-6 w-6 lg:block" />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:py-20">
          {loadError ? (
            <ErrorNotice message={loadError} onRetry={() => void loadHome()} />
          ) : (
            <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <p className={ui.eyebrow}>
                  Sunni Students Federation, Kerala
                </p>
                <h1 className="font-display mt-3 break-words text-[34px] font-bold leading-[1.08] tracking-tight text-ssf-ink sm:text-[56px]">
                  SSF Unit Hub for Kerala
                </h1>
                <p className="mt-4 max-w-xl text-[15px] leading-[1.65] text-ssf-muted sm:text-base">
                  A shared platform for autonomous SSF units across Kerala. Find your local unit to view programs,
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

                {units.length > 0 && (
                  <dl className="mt-10 grid grid-cols-3 gap-4 rounded-[16px] border border-ssf-border bg-ssf-card/80 p-4 backdrop-blur sm:gap-6 sm:p-5">
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">Active units</dt>
                      <dd className="font-display mt-1 text-2xl font-bold tabular-nums text-ssf-green sm:text-3xl">
                        {units.length}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">Total members</dt>
                      <dd className="font-display mt-1 text-2xl font-bold tabular-nums text-ssf-green sm:text-3xl">
                        {totalMembers}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">Districts represented</dt>
                      <dd className="font-display mt-1 text-2xl font-bold tabular-nums text-ssf-green sm:text-3xl">
                        {districtsCovered}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {/* Right column: Generic Platform How-It-Works Card */}
              <div className="relative lg:col-span-5">
                <PixelDaisy className="absolute -top-24 right-2 hidden h-52 w-40 lg:block" />
                <DotGrid className="absolute -bottom-6 -right-4 hidden h-10 w-24 opacity-70 lg:block" />
                <div className={`${ui.panel} relative p-6 lg:mt-24 lg:shadow-[0_16px_40px_rgba(122,74,12,0.12)]`}>
                  <h2 className="font-display text-xl font-bold text-ssf-ink">
                    {units.length === 0 ? 'Set up your unit committee hub' : 'How unit hubs work'}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ssf-muted">
                    Every SSF unit runs its own independent page. District and division serve only as directory filters.
                  </p>
                  <ul className="mt-4 space-y-3 border-t border-ssf-divider pt-4 text-sm text-ssf-ink">
                    <li>Browse public schedules, circulars, and member achievements across units without logging in.</li>
                    <li>Sign up and request to join your local unit so your committee can approve your membership.</li>
                    <li>Committee admins publish programs, confirm attendance, and award points inside their own unit.</li>
                  </ul>
                  {!hasUnit && (
                    <div className="mt-5 border-t border-ssf-divider pt-4">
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
      </section>

      {/* Units Directory */}
      <div className="mx-auto max-w-6xl space-y-16 px-4 pt-12">
        <section id="units-directory">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-[28px] font-bold text-ssf-ink sm:text-[34px]">Find Your SSF Unit</h2>
              <p className="mt-1 text-[15px] text-ssf-muted">
                Every unit operates autonomously. Filter by district or division to open a unit&apos;s page.
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-ssf-muted">
              Showing {filteredUnits.length} {filteredUnits.length === 1 ? 'unit' : 'units'}
            </span>
          </div>

          {units.length > 0 && (
            <div className="mt-6 grid gap-3 rounded-[16px] border border-ssf-border bg-ssf-card p-4 sm:grid-cols-12 sm:p-5">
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
            <div className="mt-6 space-y-3" aria-busy="true">
              <div className="h-24 animate-pulse rounded-[16px] bg-ssf-skeleton/60" />
              <div className="h-24 animate-pulse rounded-[16px] bg-ssf-skeleton/60" />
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
              {filteredUnits.map((unit) => (
                <Link
                  key={unit.id}
                  to={`/u/${unit.slug}`}
                  className="group flex flex-col justify-between gap-4 rounded-[16px] border border-ssf-border bg-ssf-card p-5 transition hover:-translate-y-0.5 hover:border-ssf-orange hover:shadow-[0_10px_28px_rgba(122,74,12,0.12)]"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    {unit.logo_url ? (
                      <img
                        src={unit.logo_url}
                        alt={`${unit.name} logo`}
                        width={48}
                        height={48}
                        className="h-12 w-12 shrink-0 rounded-[14px] border border-ssf-border object-cover"
                      />
                    ) : (
                      <div className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-ssf-green text-sm font-bold text-white">
                        {unit.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="break-words text-lg font-bold text-ssf-ink group-hover:text-ssf-orange">{unit.name}</h3>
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
          <footer className="ssf-grain ssf-sunset relative overflow-hidden rounded-[20px] px-6 py-10 text-white sm:flex sm:items-center sm:justify-between sm:px-10">
            <Sun className="pointer-events-none absolute -bottom-2 right-4 hidden h-20 w-36 opacity-40 md:block" />
            <div className="relative">
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                Want a hub for your own SSF unit?
              </h2>
              <p className="mt-1.5 text-sm text-white/85">
                Set up your unit page in minutes. Every unit keeps complete control over its own programs, notices,
                and members.
              </p>
            </div>
            <Link
              to="/create-unit"
              className="mt-5 inline-flex min-h-[44px] shrink-0 items-center justify-center relative rounded-full bg-ssf-card px-6 py-2.5 text-sm font-bold text-ssf-green transition-colors hover:bg-ssf-amber-bg sm:mt-0"
            >
              Create a Unit →
            </Link>
          </footer>
        )}
      </div>
    </main>
  );
}
