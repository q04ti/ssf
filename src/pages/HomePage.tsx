import { t } from '../lib/i18n';
import { Building2, ClipboardCheck, Info, Search, Users } from 'lucide-react';
import { CountUp } from '../components/CountUp';
import { HeroSurface, IconTile } from '../components/Assets';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { handleUnitLinkClick } from '../lib/viewTransition';
import { SiteLogo } from '../components/SiteLogo';
import { KineticHeadline } from '../components/hero/KineticHeadline';
import { StatTilesSkeleton, UnitCardsSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorNotice } from '../components/StateViews';
import { NoResults, NoUnits } from '../components/Illustrations';
import { useAuth } from '../context/AuthContext';
import { seedUnitCache } from '../hooks/useUnit';
import { api } from '../lib/api';
import { resetIntentBudget, unitCardRef, unitIntentProps, warmTopUnits } from '../lib/prefetch';
import { formatDate } from '../lib/format';
import { ui } from '../lib/ui';
import { afterPaint } from '../lib/idle';
import { prefersReducedMotion } from '../lib/motion';
import { markWelcomeSeen, shouldShowWelcome } from '../lib/welcome';
import { KERALA_DISTRICTS, type UnitSummary } from '../types';

const Onboarding = lazy(() => import('../components/Onboarding'));
const KeralaMap = lazy(() => import('../components/hero/KeralaMap'));
const GraphPaperField = lazy(() =>
  import('../components/hero/GraphPaperField').then((m) => ({ default: m.GraphPaperField })),
);

const TRENDING_LIMIT = 10;

/** Fixed-size box so the hero height is the same before and after the map chunk loads. */
function MapSlot({ children }: { children?: ReactNode }) {
  return (
    <div className="h-[clamp(420px,66svh,640px)] sm:h-[560px]">
      {children ?? (
        <div
          aria-hidden="true"
          className="h-full rounded-2xl border border-ssf-border bg-ssf-subtle/60"
        />
      )}
    </div>
  );
}

export function HomePage() {
  const { user, hasUnit, activeUnit, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [units, setUnits] = useState<UnitSummary[]>([]);
  const [trending, setTrending] = useState<Map<string, { rank: number; programs_30d: number; points_30d: number }>>(new Map());
  const [registeredCount, setRegisteredCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [district, setDistrict] = useState('All');
  const [divisionQuery, setDivisionQuery] = useState('');
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  // First-time visitors get a short onboarding flow (once units have loaded), opened after first paint so it never delays the page.
  // Hover warming gets a fresh budget each time the directory is shown.
  useEffect(() => {
    resetIntentBudget();
  }, []);

  useEffect(() => {
    // Wait for the auth session so members with a unit skip the unit picker.
    if (authLoading || !shouldShowWelcome()) return;
    let timer = 0;
    const cancel = afterPaint(() => {
      timer = window.setTimeout(() => setWelcomeOpen(true), 600);
    }, true);
    return () => {
      cancel();
      window.clearTimeout(timer);
    };
  }, [authLoading]);

  const closeWelcome = useCallback(() => {
    markWelcomeSeen();
    setWelcomeOpen(false);
  }, []);

  // Esc, the X button and backdrop clicks hide the flow for this visit only; it is shown again next visit.
  const dismissWelcome = useCallback(() => setWelcomeOpen(false), []);

  const findMyUnit = useCallback(() => {
    closeWelcome();
    const section = document.getElementById('units-directory');
    section?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    // Focus after the dialog unmounts, so its focus restore cannot override this.
    window.setTimeout(() => document.getElementById('home-search')?.focus({ preventScroll: true }), 0);
  }, [closeWelcome]);

  const loadHome = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [list, registered, ranked] = await Promise.all([
        api.getPublicUnits(),
        api.getRegisteredUserCount().catch(() => null),
        api.getTrendingUnits(),
      ]);
      seedUnitCache(list);
      setUnits(list);
      setRegisteredCount(registered);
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
    () => registeredCount ?? units.reduce((sum, u) => sum + (u.member_count || 0), 0),
    [registeredCount, units]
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

  // Most visitors open one of the first cards, so warm the top two once the directory has rendered.
  const topSlugs = shownUnits.slice(0, 2).map((u) => u.slug).join(',');
  useEffect(() => {
    if (!topSlugs) return;
    return warmTopUnits(topSlugs.split(','));
  }, [topSlugs]);


  return (
    <main className="pb-20">
      {welcomeOpen && !loading && units.length > 0 && (
        <Suspense fallback={null}>
          <Onboarding units={rankedUnits} onClose={closeWelcome} onDismiss={dismissWelcome} onSkip={findMyUnit} />
        </Suspense>
      )}
      {/* Platform Hero */}
      <section>
        <HeroSurface className="ssf-aurora">
        <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:pb-24 sm:pt-24 lg:pb-14 lg:pt-20">
          {loadError ? (
            <ErrorNotice message={loadError} onRetry={() => void loadHome()} />
          ) : (
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="min-w-0 relative lg:col-span-7 lg:self-center">
                <Suspense fallback={null}>
                  <GraphPaperField units={units} />
                </Suspense>
                <div className="flex items-center gap-4 sm:block">
                  <SiteLogo size="lg" className="shrink-0 !h-20 sm:!h-36" />
                  <div className="min-w-0 sm:contents">
                    <p className={`${ui.eyebrow}`}>
                      {t('Sunni Students Federation, Kerala')}
                    </p>
                    <KineticHeadline className="mt-2 break-words text-[28px] font-bold leading-[1.05] tracking-tight text-ssf-ink sm:mt-3 sm:text-6xl" />
                  </div>
                </div>
                <p className="mt-4 max-w-xl text-[15px] leading-[1.65] text-ssf-muted sm:text-base">
                  A shared platform for SSF units across Kerala. Find your local unit to view programs,
                  circulars, and schedules, RSVP in one tap, or set up a hub for your unit committee.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {hasUnit && activeUnit ? (
                    <>
                      <Link to="/dashboard" className={ui.btnPrimary}>
                        {t('Go to My Dashboard')}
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
                        {t('Browse Units')}
                      </a>
                    </>
                  ) : units.length > 0 ? (
                    <>
                      <a href="#units-directory" className={ui.btnPrimary}>
                        {t('Browse Units')}
                      </a>
                      {!user && (
                        <Link to="/auth/signup" className={ui.btnSecondary}>
                          {t('Sign up')}
                        </Link>
                      )}
                    </>
                  ) : (
                    <>
                      {user ? (
                        <Link to="/dashboard" className={ui.btnSecondary}>
                          {t('My Dashboard')}
                        </Link>
                      ) : (
                        <>
                          <Link to="/auth/signup" className={ui.btnPrimary}>
                            Sign up to get started
                          </Link>
                          <Link to="/auth/login" className={ui.btnSecondary}>
                            {t('Log in')}
                          </Link>
                        </>
                      )}
                    </>
                  )}
                </div>

                {loading ? (
                  <StatTilesSkeleton
                    count={3}
                    variant="plain"
                    className="mt-5 border-t border-ssf-border pt-4 sm:mt-12 sm:pt-6"
                  />
                ) : units.length > 0 && (
                  <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-ssf-border pt-4 sm:mt-12 sm:pt-6">
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">{t('Active units')}</dt>
                      <dd className="mt-1 text-2xl font-bold tabular-nums ssf-gradient-text sm:text-3xl">
                        <CountUp value={units.length} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">{t('Total members')}</dt>
                      <dd className="mt-1 text-2xl font-bold tabular-nums ssf-gradient-text sm:text-3xl">
                        <CountUp value={totalMembers} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-ssf-muted">{t('Districts represented')}</dt>
                      <dd className="mt-1 text-2xl font-bold tabular-nums ssf-gradient-text sm:text-3xl">
                        <CountUp value={districtsCovered} />
                      </dd>
                    </div>
                  </dl>
                )}
              </div>

              {/* Right column: Generic Platform How-It-Works Card */}
              <div className="min-w-0 relative space-y-6 lg:col-span-5">
                <MapSlot>
                  {loading ? null : units.length > 0 ? (
                    <Suspense fallback={<MapSlot />}>
                      <KeralaMap units={units} />
                    </Suspense>
                  ) : loadError ? null : (
                    <div className="flex h-full items-center justify-center rounded-2xl border border-ssf-border bg-ssf-subtle/60 p-6 text-center text-sm text-ssf-muted">
                      Units will appear on the map once they are approved.
                    </div>
                  )}
                </MapSlot>
                <div className={`${ui.panel} relative`}>
                  <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink">
                    <IconTile icon={Info} tone="blue" />
                    {units.length === 0 ? 'Set up your unit committee hub' : 'How unit hubs work'}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ssf-muted">
                    {t('Every SSF unit runs its own independent page. District and division serve only as directory filters.')}
                  </p>
                  <ol className="mt-5 space-y-3.5 text-sm text-ssf-ink">
                    <li className="flex items-start gap-3 border-t border-ssf-divider pt-3.5">
                      <span aria-hidden="true" className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ssf-green text-xs font-bold tabular-nums text-white">1</span>
                      <span className="min-w-0 flex-1">Browse public schedules, circulars, and member achievements across units without logging in.</span>
                      <Search className="mt-0.5 h-4 w-4 shrink-0 text-ssf-muted" aria-hidden="true" />
                    </li>
                    <li className="flex items-start gap-3 border-t border-ssf-divider pt-3.5">
                      <span aria-hidden="true" className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ssf-green text-xs font-bold tabular-nums text-white">2</span>
                      <span className="min-w-0 flex-1">Sign up and request to join your local unit so your committee can approve your membership.</span>
                      <Users className="mt-0.5 h-4 w-4 shrink-0 text-ssf-muted" aria-hidden="true" />
                    </li>
                    <li className="flex items-start gap-3 border-t border-ssf-divider pt-3.5">
                      <span aria-hidden="true" className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ssf-green text-xs font-bold tabular-nums text-white">3</span>
                      <span className="min-w-0 flex-1">Committee admins publish programs, confirm attendance, and award points inside their own unit.</span>
                      <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-ssf-muted" aria-hidden="true" />
                    </li>
                  </ol>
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
              <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Building2} />{t('Find Your SSF Unit')}</h2>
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
            <div className="mt-6 flex gap-2 sm:grid sm:grid-cols-12 sm:gap-3">
              <div className="min-w-0 flex-1 transition-[flex-grow] duration-300 focus-within:flex-[4] motion-reduce:transition-none sm:flex-none sm:transition-none sm:col-span-5">
                <label htmlFor="home-search" className={`${ui.label} sr-only sm:not-sr-only`}>
                  {t('Unit Name')}
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted max-sm:left-2 max-sm:top-2.5 max-sm:h-3.5 max-sm:w-3.5" aria-hidden="true" />
                  <input
                    id="home-search"
                    inputMode="search"
                    enterKeyHint="search"
                    autoCorrect="off"
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('Search by unit name')}
                    className={`${ui.input} pl-9 max-sm:pl-7 max-sm:min-h-[44px] sm:min-h-[36px] max-sm:rounded-lg max-sm:px-2 max-sm:py-1.5 max-sm:text-xs max-sm:truncate`}
                  />
                </div>
              </div>
              <div className="min-w-0 flex-1 transition-[flex-grow] duration-300 focus-within:flex-[4] motion-reduce:transition-none sm:flex-none sm:transition-none sm:col-span-4">
                <label htmlFor="home-district" className={`${ui.label} sr-only sm:not-sr-only`}>
                  {t('District')}
                </label>
                <select
                  id="home-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className={`${ui.input} max-sm:min-h-[44px] sm:min-h-[36px] max-sm:rounded-lg max-sm:px-2 max-sm:py-1.5 max-sm:text-xs max-sm:truncate`}
                >
                  <option value="All">{t('All Districts')}</option>
                  {KERALA_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0 flex-1 transition-[flex-grow] duration-300 focus-within:flex-[4] motion-reduce:transition-none sm:flex-none sm:transition-none sm:col-span-3">
                <label htmlFor="home-division" className={`${ui.label} sr-only sm:not-sr-only`}>
                  {t('Division')}
                </label>
                <input
                  id="home-division"
                  type="text"
                  value={divisionQuery}
                  onChange={(e) => setDivisionQuery(e.target.value)}
                  placeholder={t('Division')}
                  className={`${ui.input} max-sm:min-h-[44px] sm:min-h-[36px] max-sm:rounded-lg max-sm:px-2 max-sm:py-1.5 max-sm:text-xs max-sm:truncate`}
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
                illustration={<NoUnits />}
                title="No units registered yet"
                description="There are no SSF units published yet. Sign up with your email and create a unit to open the first hub."
                action={
                  !user ? (
                    <Link to="/auth/signup" className={ui.btnSecondary}>
                      {t('Sign up')}
                    </Link>
                  ) : undefined
                }
              />
            </div>
          ) : filteredUnits.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                illustration={<NoResults />}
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
                  onClick={(e) => handleUnitLinkClick(e, `/u/${unit.slug}`, navigate)}
                  {...unitIntentProps(unit.slug)}
                  ref={unitCardRef(unit.slug)}
                  className={`group flex flex-col justify-between gap-4 rounded-2xl border border-ssf-border bg-white p-5 touch-manipulation active:opacity-90 active:duration-100 ${ui.panelHover}`}
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="min-w-0">
                      <h3 data-vt-title className="break-words text-lg font-bold text-ssf-ink group-hover:text-ssf-blue">{unit.name}</h3>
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
      </div>
    </main>
  );
}
