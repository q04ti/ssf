import { t } from '../lib/i18n';
import { Award, Building2, Calendar, CalendarCheck, ClipboardCheck, Compass, FileBadge, FileText, MapPin, Megaphone, Plus, Share2, Trophy } from 'lucide-react';
import { shareProgressCard } from '../lib/shareCard';
import { IconTile } from '../components/Assets';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AchievementBadge, LevelBadge, StreakBadge } from '../components/LevelBadge';
import { PointsTicker } from '../components/PointsTicker';
import { PushToggle } from '../components/PushToggle';
import { usePointsDelta } from '../hooks/usePointsDelta';
import { PageHeader } from '../components/PageHeader';
import { DashboardSkeleton, PageHeaderSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorNotice } from '../components/StateViews';
import { EmptyInbox, NoCirculars, NoMembers, NoPoints, NoPrograms, NoUnits } from '../components/Illustrations';
import { useAuth } from '../context/AuthContext';
import { api, type MyDashboardData } from '../lib/api';
import { invalidateUnitCache } from '../hooks/useUnit';
import { ProgramRsvp } from '../components/unit/ProgramRsvp';
import { useConfirm } from '../components/ConfirmDialog';
import { CollapsibleRow } from '../components/CollapsibleRow';
import { formatDate, formatDateShort, formatDateTime } from '../lib/format';
import { isPastProgram } from '../lib/levels';
import { getUnitAccentStyle, unitThemeClass } from '../lib/theme';
import { unitIntentProps } from '../lib/prefetch';
import { ui } from '../lib/ui';
import type { Circular, Program, UnitUpdate } from '../types';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function DashboardPage() {
  useDocumentTitle('Dashboard | SSF Unit Hub');
  const { user, activeUnit, hasUnit, refreshAuth } = useAuth();
  const confirm = useConfirm();
  const [data, setData] = useState<MyDashboardData | null>(null);
  const [unitPrograms, setUnitPrograms] = useState<Program[]>([]);
  const [unitCirculars, setUnitCirculars] = useState<Circular[]>([]);
  const [unitUpdates, setUnitUpdates] = useState<UnitUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sectionError, setSectionError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [leavingUnit, setLeavingUnit] = useState(false);
  const [streak, setStreak] = useState<number | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSectionError(null);
    try {
      const res = await api.getMyDashboardData();
      setData(res);

      const primaryApproved =
        res.memberships.find((m) => m.status === 'approved')?.unit ||
        res.createdUnits.find((u) => u.status === 'approved') ||
        null;

      if (primaryApproved) {
        api.getMyStreak(primaryApproved.id).then(setStreak).catch(() => setStreak(null));
        const [progs, circs, upds] = await Promise.allSettled([
          api.listProgramsForUnit(primaryApproved.id),
          api.getCircularsForUnit(primaryApproved.id),
          api.getUpdatesForUnit(primaryApproved.id),
        ]);
        const failed: string[] = [];
        if (progs.status === 'fulfilled') {
          setUnitPrograms(progs.value.filter((p) => !isPastProgram(p)).slice(0, 4));
        } else {
          setUnitPrograms([]);
          failed.push('programs');
        }
        if (circs.status === 'fulfilled') {
          setUnitCirculars(circs.value.slice(0, 3));
        } else {
          setUnitCirculars([]);
          failed.push('circulars');
        }
        if (upds.status === 'fulfilled') {
          setUnitUpdates(upds.value.slice(0, 3));
        } else {
          setUnitUpdates([]);
          failed.push('updates');
        }
        if (failed.length > 0) setSectionError(`Could not load unit ${failed.join(', ')}.`);
      } else {
        setUnitPrograms([]);
        setUnitCirculars([]);
        setUnitUpdates([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const ownMembership = data?.memberships.find((m) => m.status === 'approved');
  const pointsDelta = usePointsDelta(
    user && ownMembership ? `${user.id}:${ownMembership.unit.id}:verified` : null,
    ownMembership?.total_points,
  );

  if (loading) {
    return (
      <main>
        <PageHeaderSkeleton />
        <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
          <DashboardSkeleton />
        </div>
      </main>
    );
  }
  if (error || !data) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10">
        <ErrorNotice message={error || 'Unable to load dashboard.'} onRetry={() => void loadDashboard()} />
      </main>
    );
  }

  const approvedMembership = data.memberships.find((m) => m.status === 'approved') || null;
  const pendingMembership = data.memberships.find((m) => m.status === 'pending') || null;
  const accentStyle = getUnitAccentStyle(approvedMembership?.unit.theme_colour);
  const primaryUnit = approvedMembership?.unit || data.createdUnits.find((u) => u.status !== 'rejected') || activeUnit;

  const handleLeaveUnit = async (unitId: string, unitName: string, isPending: boolean) => {
    const ok = await confirm(
      isPending
        ? {
            title: 'Cancel join request?',
            message: `Your pending request to join ${unitName} will be withdrawn. You can send a new request later.`,
            confirmLabel: 'Cancel request',
            cancelLabel: 'Keep request',
          }
        : {
            title: `Leave ${unitName}?`,
            message: `You will leave ${unitName} and your RSVPs for upcoming programs in this unit will be removed. This cannot be undone.`,
            confirmLabel: 'Leave unit',
          },
    );
    if (!ok) return;
    setActionError(null);
    setLeavingUnit(true);
    try {
      await api.leaveUnit(unitId);
      invalidateUnitCache();
      await refreshAuth();
      await loadDashboard();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not leave unit.');
    } finally {
      setLeavingUnit(false);
    }
  };

  return (
    <main>
      <PageHeader
        variant="sun"
        eyebrow="Your dashboard"
        title={<>Welcome, {user?.full_name}</>}
        subtitle={
          primaryUnit
            ? `${primaryUnit.name} updates, programs, verified points, and certificates.`
            : 'Track your unit, upcoming RSVPs, verified points, badges, and certificates.'
        }
        actions={
          !hasUnit && (
            <Link to="/create-unit" className={ui.btnPrimary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('Create a Unit')}
            </Link>
          )
        }
      />
      <div className={`mx-auto max-w-6xl space-y-10 px-4 py-10 ${unitThemeClass(accentStyle)}`} style={accentStyle}>

      {/* Submitted Units Status (pending / rejected only; approved appears in My Unit below) */}
      {data.createdUnits.some((u) => u.status !== 'approved') && (
        <section>
          <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Building2} />Unit Submissions</h2>
          <div className={`mt-3 ${ui.dividerList}`}>
            {data.createdUnits
              .filter((u) => u.status !== 'approved')
              .map((u) => (
                <div key={u.id} className={`flex flex-wrap items-center justify-between gap-3 ${ui.panel}`}>
                  <div>
                    <p className="font-bold text-ssf-ink">{u.name}</p>
                    <p className="text-xs text-ssf-muted">
                      /u/{u.slug}, {u.district}
                    </p>
                    {u.status === 'rejected' && u.rejection_reason && (
                      <p className="mt-1 text-xs font-medium text-ssf-danger">Reason: {u.rejection_reason}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-full border border-ssf-blue-border bg-ssf-blue-tint px-3 py-1 text-xs font-bold uppercase text-ssf-blue-dark">
                      {u.status}
                    </span>
                    {u.status === 'rejected' && !hasUnit && (
                      <Link to="/create-unit" className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline">
                        Edit and Resubmit
                      </Link>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {actionError && (
        <div role="alert" className="rounded-2xl bg-ssf-danger-bg px-4 py-3 text-sm font-medium text-ssf-danger">
          {actionError}
        </div>
      )}

      {/* Pending Join Request Banner */}
      {!approvedMembership && pendingMembership && (
        <section className="relative overflow-hidden rounded-2xl bg-ssf-subtle p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-ssf-blue-dark">Join Request Pending</p>
          <h2 className="mt-1 text-xl font-bold text-ssf-ink">
            Waiting for approval from {pendingMembership.unit.name}
          </h2>
          <p className="mt-1.5 text-sm text-ssf-muted">
            Your request to join <strong className="text-ssf-ink">{pendingMembership.unit.name}</strong> has been sent
            to its Unit Admin. Once approved, your unit updates, programs, and points will appear here.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to={`/u/${pendingMembership.unit.slug}`} className={ui.btnSecondary}>
              View {pendingMembership.unit.name}
            </Link>
            <button
              type="button"
              disabled={leavingUnit}
              onClick={() => handleLeaveUnit(pendingMembership.unit.id, pendingMembership.unit.name, true)}
              className={ui.btnDanger}
            >
              {leavingUnit ? 'Cancelling...' : 'Cancel Join Request'}
            </button>
          </div>
        </section>
      )}

      {/* My Unit Summary */}
      {approvedMembership ? (
        <section>
          {user && <div className="mb-6"><PushToggle userId={user.id} /></div>}
          <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Trophy} />{t('My Unit and Points')}</h2>
          <div className="mt-5 grid gap-8 lg:grid-cols-12">
            {/* Unit Card */}
            <div className="relative min-w-0 rounded-2xl bg-ssf-green p-6 text-white transition-transform duration-200 active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 sm:p-7 lg:col-span-5">
              <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 break-words">
                  <Link
                    to={`/u/${approvedMembership.unit.slug}`}
                    {...unitIntentProps(approvedMembership.unit.slug)}
                    className="text-2xl font-bold text-white hover:underline after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {approvedMembership.unit.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-white/85">
                    {approvedMembership.unit.district},{' '}
                    <span className="capitalize">{approvedMembership.role}</span>
                  </p>
                </div>
                <div className="shrink-0"><LevelBadge level={approvedMembership.level} /></div>
              </div>

              <div className="mt-6 flex items-end justify-between rounded-2xl bg-white/15 px-5 py-4">
                <div>
                  <p className="text-6xl font-bold tabular-nums text-white">
                    <PointsTicker value={approvedMembership.total_points} delta={pointsDelta} />
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/90">{t('Verified Points')}</p>
                </div>
                <Trophy className="h-9 w-9 text-white" aria-hidden="true" />
              </div>

              {streak !== null && (
                <div className="mt-4">
                  <StreakBadge weeks={streak} className="!text-xs text-white" />
                </div>
              )}

              <div className="mt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-white/90">{t('My Badges')}</p>
                {approvedMembership.badges.length === 0 ? (
                  <p className="mt-1.5 text-xs text-white/85">Attend your first program to earn a badge.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {approvedMembership.badges.map((b) => (
                      <AchievementBadge key={b.id} name={b.badge_name} />
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5">
                {(approvedMembership.level === 'Silver' || approvedMembership.level === 'Gold') && (
                  <Link
                    to={`/certificate/${approvedMembership.unit.slug}`}
                    className="relative z-10 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-ssf-blue-border bg-ssf-blue-tint px-4 py-2 text-xs font-semibold text-ssf-blue-dark hover:border-ssf-blue-dark"
                  >
                    <FileBadge className="h-3.5 w-3.5" aria-hidden="true" />
                    Download {approvedMembership.level} Certificate
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const colour = (approvedMembership.unit as { theme_colour?: string | null }).theme_colour;
                    void shareProgressCard({
                      name: user?.full_name ?? 'SSF member',
                      unitName: approvedMembership.unit.name,
                      district: approvedMembership.unit.district,
                      points: approvedMembership.total_points,
                      level: approvedMembership.level,
                      streakWeeks: streak,
                      accent: colour && colour.toLowerCase() !== '#059669' ? colour : '#17562A',
                    });
                  }}
                  className="relative z-10 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/40 bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('Share my progress')}
                </button>
                <button
                  type="button"
                  disabled={leavingUnit}
                  onClick={() => handleLeaveUnit(approvedMembership.unit.id, approvedMembership.unit.name, false)}
                  className={`relative z-10 ${ui.btnDanger} text-xs`}
                >
                  {leavingUnit ? 'Leaving...' : 'Leave Unit'}
                </button>
              </div>
              </div>
            </div>

            {/* Unit Updates, Upcoming Programs & Circulars */}
            <div className="min-w-0 space-y-8 lg:col-span-7">
              {sectionError && <ErrorNotice message={sectionError} onRetry={() => void loadDashboard()} />}
              <div className={ui.panel}>
                <div className={`flex items-center justify-between ${ui.sectionHeader}`}>
                  <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink">
                    <IconTile icon={Calendar} />
                    Upcoming at {approvedMembership.unit.name}
                  </h3>
                  <Link
                    to={`/u/${approvedMembership.unit.slug}/programs`}
                    className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline"
                  >
                    {t('All programs')}
                  </Link>
                </div>
                {unitPrograms.length === 0 ? (
                  <EmptyState
                    illustration={<NoPrograms />}
                    compact
                    title="No upcoming programs"
                    description="No upcoming programs posted yet."
                  />
                ) : (
                  <div className={ui.dividerList}>
                    {unitPrograms.map((p) => (
                      <Link
                        key={p.id}
                        to={`/u/${approvedMembership.unit.slug}/programs/${p.id}`}
                        className={`${ui.row} flex items-center justify-between gap-3 transition hover:bg-white`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ssf-ink">{p.title}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ssf-muted">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-ssf-green" aria-hidden="true" />
                              {formatDateTime(p.date, p.start_time)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-ssf-green" aria-hidden="true" />
                              {p.venue}
                            </span>
                          </p>
                        </div>
                        <ProgramRsvp programId={p.id}>
                          {({ info }) => (
                            <span className="min-w-[3.75rem] shrink-0 rounded-full bg-ssf-green px-3 py-1 text-center text-xs font-bold text-white">
                              {info?.user_rsvp_status === 'going' ? 'Going' : 'RSVP'}
                            </span>
                          )}
                        </ProgramRsvp>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {(unitUpdates.length > 0 || unitCirculars.length > 0) && (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div className={ui.panel}>
                    <h3 className={`flex items-center gap-2.5 text-lg font-bold text-ssf-ink ${ui.sectionHeader}`}>
                      <IconTile icon={Megaphone} />
                      Unit Updates
                    </h3>
                    {unitUpdates.length === 0 ? (
                      <div className="mt-3">
                        <EmptyState illustration={<EmptyInbox />} compact title="No updates yet" description="No updates posted yet." />
                      </div>
                    ) : (
                      <div className={ui.dividerList}>
                        {unitUpdates.map((u) => (
                          <div key={u.id} className={ui.row}>
                            <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ssf-green">
                              <Megaphone className="h-3 w-3" aria-hidden="true" />
                              {u.update_type}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-ssf-ink">{u.title}</p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-ssf-muted">{u.body}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={ui.panel}>
                    <div className={`flex items-center justify-between ${ui.sectionHeader}`}>
                      <h3 className="flex items-center gap-2.5 text-lg font-bold text-ssf-ink"><IconTile icon={FileText} />Latest Circulars</h3>
                      <Link
                        to={`/u/${approvedMembership.unit.slug}/circulars`}
                        className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline"
                      >
                        All circulars
                      </Link>
                    </div>
                    {unitCirculars.length === 0 ? (
                      <div className="mt-3">
                        <EmptyState illustration={<NoCirculars />} compact title="No circulars yet" description="No circulars published yet." />
                      </div>
                    ) : (
                      <div className={ui.dividerList}>
                        {unitCirculars.map((c) => (
                          <Link
                            key={c.id}
                            to={`/u/${approvedMembership.unit.slug}/circulars`}
                            className={`${ui.row} block transition hover:bg-white`}
                          >
                            <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-ssf-green">
                              <FileText className="h-3 w-3" aria-hidden="true" />
                              {c.category}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-ssf-ink">{c.title}</p>
                            <p className="mt-0.5 text-[11px] text-ssf-muted">{formatDate(c.published_at)}</p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : !pendingMembership ? (
        <section>
          <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Trophy} />{t('My Unit and Points')}</h2>
          <div className="mt-4">
            <EmptyState
              illustration={<NoUnits />}
              title="You have not joined a unit yet"
              description="Browse SSF units across Kerala to send a join request, or create a hub for your own unit."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/units" className={ui.btnSecondary}>
                    Browse all units
                  </Link>
                  <Link to="/create-unit" className={ui.btnPrimary}>
                    {t('Create a Unit')}
                  </Link>
                </div>
              }
            />
          </div>
        </section>
      ) : null}

      {/* Open Two-Column Split for RSVPs & Attendance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className={`relative overflow-hidden ${ui.panel}`}>
          <h2 className="relative flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={CalendarCheck} />My Upcoming RSVPs</h2>
          {data.rsvps.length === 0 ? (
            <div className="relative mt-4">
              <EmptyState
                illustration={<NoPrograms />}
                compact
                title="No active RSVPs"
                description="RSVP to a program and it will show up here."
                action={
                  <Link to="/units" className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline">
                    Browse units
                  </Link>
                }
              />
            </div>
          ) : (
            <div className={`relative mt-3 ${ui.dividerList}`}>
              {data.rsvps.map(({ program, unit }) =>
                program && unit ? (
                  <Link
                    key={program.id}
                    to={`/u/${unit.slug}/programs/${program.id}`}
                    className={`${ui.row} flex items-center justify-between gap-3 transition hover:bg-white`}
                  >
                    <div className="min-w-0 break-words">
                      <p className="text-sm font-bold text-ssf-ink">{program.title}</p>
                      <p className="text-xs text-ssf-muted">
                        {unit.name}, {formatDateTime(program.date, program.start_time)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-ssf-green px-3 py-1 text-xs font-bold text-white">Going</span>
                  </Link>
                ) : null
              )}
            </div>
          )}
        </section>

        <section className={`relative overflow-hidden ${ui.panel}`}>
          <h2 className="relative flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={ClipboardCheck} />My Attendance History</h2>
          {data.attendanceHistory.length === 0 ? (
            <div className="relative mt-4">
              <EmptyState
                illustration={<NoMembers />}
                compact
                title="No attendance yet"
                description="No confirmed attendances yet."
              />
            </div>
          ) : (
            <div className={`relative mt-3 ${ui.dividerList}`}>
              {data.attendanceHistory.map(({ attendance, program, unit }) =>
                program && unit ? (
                  <CollapsibleRow
                    key={attendance.id}
                    label="Verified"
                    icon={ClipboardCheck}
                    title={program.title}
                    date={formatDateShort(program.date)}
                  >
                    <p className="text-xs text-ssf-muted">
                      {unit.name}, {formatDate(program.date)}
                    </p>
                    <Link
                      to={`/u/${unit.slug}/programs/${program.id}`}
                      className="mt-2 inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline"
                    >
                      View details
                    </Link>
                  </CollapsibleRow>
                ) : null
              )}
            </div>
          )}
        </section>
      </div>

      {/* My Points Log */}
      <section className={ui.panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Award} />My Points History</h2>
          <span className="text-xs text-ssf-ink/80">Points are awarded only by Unit Admins.</span>
        </div>

        {data.pointsHistory.length === 0 ? (
          <div className="mt-4">
            <EmptyState illustration={<NoPoints />} compact title="No points yet" description="No points recorded yet." />
          </div>
        ) : (
          <div className="mt-4 grid gap-2.5">
            {data.pointsHistory.map((log) => (
              <CollapsibleRow
                key={log.id}
                label={log.source_type}
                icon={Award}
                title={log.reason}
                date={formatDateShort(log.created_at)}
                trailing={
                  <span className="text-sm font-bold tabular-nums text-ssf-green">+{log.points}</span>
                }
              >
                <p className="text-xs text-ssf-muted">
                  {log.unit_name}, {formatDate(log.created_at)}
                </p>
                <p className="mt-0.5 text-xs capitalize text-ssf-muted">Source: {log.source_type}</p>
              </CollapsibleRow>
            ))}
          </div>
        )}
      </section>

      {/* Account & Hub Directory Settings */}
      <section className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl bg-ssf-subtle p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-ssf-ink">
            <Award className="h-4 w-4 text-ssf-green" aria-hidden="true" />
            Account &amp; SSF Hub Directory
          </div>
          <p className="mt-1 text-xs text-ssf-muted">
            One person can belong to one SSF unit. Need to look up another unit&apos;s public page in Kerala?
          </p>
        </div>
        <Link to="/units" className={`${ui.btnSecondary} shrink-0 text-xs`}>
          <Compass className="h-4 w-4 text-ssf-green" aria-hidden="true" />
          Browse all SSF units
        </Link>
      </section>
      </div>
    </main>
  );
}
