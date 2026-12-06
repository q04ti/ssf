import { Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorNotice } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate } from '../lib/levels';
import { ui } from '../lib/ui';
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
    <main className="bg-white pb-20">
      {/* Platform Hero */}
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
                  SSF Unit Hub for Kerala
                </h1>
                <p className="mt-4 max-w-xl text-[15px] leading-[1.65] text-[#4E5D53] sm:text-base">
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
                        className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[#1B4D3E] hover:underline"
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
                            className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[#1B4D3E] hover:underline"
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
                  <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-[#E7ECE8] pt-6">
                    <div>
                      <dt className="text-xs font-medium text-[#4E5D53]">Active units</dt>
                      <dd className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#1B4D3E] sm:text-3xl">
                        {units.length}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#4E5D53]">Total members</dt>
                      <dd className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#1B4D3E] sm:text-3xl">
                        {totalMembers}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#4E5D53]">Districts represented</dt>
                      <dd className="font-display mt-1 text-2xl font-extrabold tabular-nums text-[#1B4D3E] sm:text-3xl">
                        {districtsCovered}
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {/* Right column: Generic Platform How-It-Works Card */}
              <div className="lg:col-span-5">
                <div className={`${ui.panel} p-6`}>
                  <h2 className="font-display text-lg font-extrabold text-[#111A14]">
                    {units.length === 0 ? 'Set up your unit committee hub' : 'How unit hubs work'}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4E5D53]">
                    Every SSF unit runs its own independent page. District and division serve only as directory filters.
                  </p>
                  <ul className="mt-4 space-y-3 border-t border-[#E7ECE8] pt-4 text-sm text-[#111A14]">
                    <li>Browse public schedules, circulars, and member achievements across units without logging in.</li>
                    <li>Sign up and request to join your local unit so your committee can approve your membership.</li>
                    <li>Committee admins publish programs, confirm attendance, and award points inside their own unit.</li>
                  </ul>
                  {!hasUnit && (
                    <div className="mt-5 border-t border-[#E7ECE8] pt-4">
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
              <h2 className="font-display text-[26px] font-extrabold text-[#111A14]">Find Your SSF Unit</h2>
              <p className="mt-1 text-[15px] text-[#4E5D53]">
                Every unit operates autonomously. Filter by district or division to open a unit&apos;s page.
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
