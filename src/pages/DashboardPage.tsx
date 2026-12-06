import { Award, Calendar, Compass, FileBadge, FileText, MapPin, Megaphone, Plus, Settings, Trophy } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../components/LevelBadge';
import { Orb, SectionMarker, Sparkle, MosaicDissolve } from '../components/Motifs';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, ErrorNotice, PageSkeleton } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { api, type MyDashboardData } from '../lib/api';
import { formatDate, formatTime, isPastProgram } from '../lib/levels';
import { ui } from '../lib/ui';
import type { Circular, Program, UnitUpdate } from '../types';

export function DashboardPage() {
  const { user, activeUnit, hasUnit, refreshAuth } = useAuth();
  const [data, setData] = useState<MyDashboardData | null>(null);
  const [unitPrograms, setUnitPrograms] = useState<Program[]>([]);
  const [unitCirculars, setUnitCirculars] = useState<Circular[]>([]);
  const [unitUpdates, setUnitUpdates] = useState<UnitUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [leavingUnit, setLeavingUnit] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMyDashboardData();
      setData(res);

      const primaryApproved =
        res.memberships.find((m) => m.status === 'approved')?.unit ||
        res.createdUnits.find((u) => u.status === 'approved') ||
        null;

      if (primaryApproved) {
        const [progs, circs, upds] = await Promise.all([
          api.getProgramsForUnit(primaryApproved.id),
          api.getCircularsForUnit(primaryApproved.id),
          api.getUpdatesForUnit(primaryApproved.id),
        ]);
        setUnitPrograms(progs.filter((p) => !isPastProgram(p)).slice(0, 4));
        setUnitCirculars(circs.slice(0, 3));
        setUnitUpdates(upds.slice(0, 3));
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

  if (loading) {
    return <PageSkeleton rows={3} />;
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
  const primaryUnit = approvedMembership?.unit || data.createdUnits.find((u) => u.status !== 'rejected') || activeUnit;

  const handleLeaveUnit = async (unitId: string, unitName: string, isPending: boolean) => {
    const promptText = isPending
      ? `Cancel your pending join request to ${unitName}?`
      : `Leave ${unitName}? Your RSVPs for upcoming programs in this unit will be removed.`;
    if (!window.confirm(promptText)) return;
    setActionError(null);
    setLeavingUnit(true);
    try {
      await api.leaveUnit(unitId);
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
          <>
          {!hasUnit && (
            <Link to="/create-unit" className={ui.btnPrimary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create a Unit
            </Link>
          )}
          {primaryUnit && primaryUnit.status === 'approved' && (
            <Link to={`/u/${primaryUnit.slug}`} className={ui.btnSecondary}>
              Open {primaryUnit.name}
            </Link>
          )}
          {approvedMembership?.role === 'admin' && (
            <Link to={`/u/${approvedMembership.unit.slug}/admin`} className={ui.btnPrimary}>
              <Settings className="h-4 w-4" aria-hidden="true" />
              Committee Panel
            </Link>
          )}
                  </>
        }
      />
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">

      {/* Submitted Units Status (pending / rejected only; approved appears in My Unit below) */}
      {data.createdUnits.some((u) => u.status !== 'approved') && (
        <section>
          <h2 className="font-display flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><SectionMarker variant={3} />Unit Submissions</h2>
          <div className={`mt-3 ${ui.dividerList}`}>
            {data.createdUnits
              .filter((u) => u.status !== 'approved')
              .map((u) => (
                <div key={u.id} className={`flex flex-wrap items-center justify-between gap-3 ${ui.panelAmber}`}>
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
                    <span className="rounded-full border border-ssf-amber-border bg-ssf-amber-bg px-3 py-1 text-xs font-bold uppercase text-ssf-amber-text">
                      {u.status}
                    </span>
                    {u.status === 'rejected' && !hasUnit && (
                      <Link to="/create-unit" className="text-xs font-semibold text-ssf-green hover:underline">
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
        <div role="alert" className="rounded-[18px] bg-ssf-danger-bg px-4 py-3 text-sm font-medium text-ssf-danger">
          {actionError}
        </div>
      )}

      {/* Pending Join Request Banner */}
      {!approvedMembership && pendingMembership && (
        <section className="relative overflow-hidden rounded-[28px] bg-[#FBEBC0] p-6 sm:p-8">
          <Orb tone="amber" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64" />
          <p className="text-xs font-bold uppercase tracking-wider text-ssf-amber-text">Join Request Pending</p>
          <h2 className="font-display mt-1 text-xl font-bold text-ssf-ink">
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
          <h2 className="font-display flex items-center gap-2.5 text-[26px] font-bold text-ssf-ink"><SectionMarker variant={0} />My Unit and Points</h2>
          <div className="mt-5 grid gap-8 lg:grid-cols-12">
            {/* Unit Card */}
            <div className="ssf-grain relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1F5A43] via-[#2F6B47] to-[#174534] p-6 text-white shadow-[0_18px_40px_-18px_rgba(31,90,67,0.7)] sm:p-7 lg:col-span-5">
              <Orb tone="amber" className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 opacity-80" />
              <Orb tone="peach" className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 opacity-50" />
              <Sparkle className="pointer-events-none absolute right-6 bottom-28 h-6 w-6" color="#F7DC9B" />
              <div className="relative">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link
                    to={`/u/${approvedMembership.unit.slug}`}
                    className="font-display text-2xl font-bold text-white hover:underline"
                  >
                    {approvedMembership.unit.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-white/85">
                    {approvedMembership.unit.district},{' '}
                    <span className="capitalize">{approvedMembership.role}</span>
                  </p>
                </div>
                <LevelBadge level={approvedMembership.level} />
              </div>

              <div className="mt-6 flex items-end justify-between rounded-[20px] bg-white/15 px-5 py-4 backdrop-blur-sm">
                <div>
                  <p className="font-display text-6xl font-bold tabular-nums text-white">
                    {approvedMembership.total_points}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/90">Verified Points</p>
                </div>
                <Trophy className="h-9 w-9 text-[#F7DC9B]" aria-hidden="true" />
              </div>

              <div className="mt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-white/90">My Badges</p>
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
                <Link to={`/u/${approvedMembership.unit.slug}`} className={ui.btnSecondary}>
                  Unit Hub
                </Link>
                {approvedMembership.role === 'admin' && (
                  <Link to={`/u/${approvedMembership.unit.slug}/admin`} className={ui.btnPrimary}>
                    <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                    Unit Admin
                  </Link>
                )}
                {(approvedMembership.level === 'Silver' || approvedMembership.level === 'Gold') && (
                  <Link
                    to={`/certificate/${approvedMembership.unit.slug}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-ssf-amber-border bg-ssf-amber-bg px-4 py-2 text-xs font-semibold text-ssf-amber-text hover:border-ssf-amber-text"
                  >
                    <FileBadge className="h-3.5 w-3.5" aria-hidden="true" />
                    Download {approvedMembership.level} Certificate
                  </Link>
                )}
                <button
                  type="button"
                  disabled={leavingUnit}
                  onClick={() => handleLeaveUnit(approvedMembership.unit.id, approvedMembership.unit.name, false)}
                  className={`${ui.btnDanger} text-xs`}
                >
                  {leavingUnit ? 'Leaving...' : 'Leave Unit'}
                </button>
              </div>
              </div>
            </div>

            {/* Unit Updates, Upcoming Programs & Circulars */}
            <div className="space-y-8 lg:col-span-7">
              <div className={ui.panelPeach}>
                <div className={`flex items-center justify-between ${ui.sectionHeader}`}>
                  <h3 className="font-display flex items-center gap-2.5 text-lg font-bold text-ssf-ink">
                    <SectionMarker variant={0} />
                    Upcoming at {approvedMembership.unit.name}
                  </h3>
                  <Link
                    to={`/u/${approvedMembership.unit.slug}/programs`}
                    className="text-xs font-semibold text-ssf-green hover:underline"
                  >
                    All programs
                  </Link>
                </div>
                {unitPrograms.length === 0 ? (
                  <p className="rounded-[16px] bg-white/60 px-4 py-4 text-sm text-ssf-ink/80">No upcoming programs posted yet.</p>
                ) : (
                  <div className={ui.dividerList}>
                    {unitPrograms.map((p) => (
                      <Link
                        key={p.id}
                        to={`/u/${approvedMembership.unit.slug}/programs/${p.id}`}
                        className={`${ui.row} flex items-center justify-between gap-3 transition hover:bg-white hover:shadow-md`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ssf-ink">{p.title}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ssf-muted">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-ssf-green" aria-hidden="true" />
                              {formatDate(p.date)}, {formatTime(p.start_time)}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-ssf-green" aria-hidden="true" />
                              {p.venue}
                            </span>
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-ssf-green px-3 py-1 text-xs font-bold text-white">
                          {p.user_rsvp_status === 'going' ? 'Going' : 'RSVP'}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {(unitUpdates.length > 0 || unitCirculars.length > 0) && (
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className={ui.panelSage}>
                    <h3 className={`font-display text-base font-bold text-ssf-ink ${ui.sectionHeader}`}>
                      <SectionMarker variant={1} />
                      Unit Updates
                    </h3>
                    {unitUpdates.length === 0 ? (
                      <p className="mt-3 text-xs text-ssf-muted">No updates posted yet.</p>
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

                  <div className={ui.panelBlush}>
                    <div className={`flex items-center justify-between ${ui.sectionHeader}`}>
                      <h3 className="font-display flex items-center gap-2.5 text-base font-bold text-ssf-ink"><SectionMarker variant={2} />Latest Circulars</h3>
                      <Link
                        to={`/u/${approvedMembership.unit.slug}/circulars`}
                        className="text-xs font-semibold text-ssf-green hover:underline"
                      >
                        All circulars
                      </Link>
                    </div>
                    {unitCirculars.length === 0 ? (
                      <p className="mt-3 text-xs text-ssf-muted">No circulars published yet.</p>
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
          <h2 className="font-display flex items-center gap-2.5 text-[26px] font-bold text-ssf-ink"><SectionMarker variant={0} />My Unit and Points</h2>
          <div className="mt-4">
            <EmptyState
              title="You have not joined a unit yet"
              description="Browse SSF units across Kerala to send a join request, or create a hub for your own unit."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/units" className={ui.btnSecondary}>
                    Browse all units
                  </Link>
                  <Link to="/create-unit" className={ui.btnPrimary}>
                    Create a Unit
                  </Link>
                </div>
              }
            />
          </div>
        </section>
      ) : null}

      {/* Open Two-Column Split for RSVPs & Attendance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className={`relative overflow-hidden ${ui.panelAmber}`}>
          <Orb tone="amber" className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 opacity-80" />
          <h2 className="font-display relative flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><SectionMarker variant={0} />My Upcoming RSVPs</h2>
          {data.rsvps.length === 0 ? (
            <div className="relative mt-4 rounded-[18px] bg-white/60 px-4 py-8 text-center">
              <MosaicDissolve className="mx-auto mb-3 h-12 w-20" />
              <p className="text-sm font-medium text-ssf-ink">No active RSVPs yet.</p>
            </div>
          ) : (
            <div className={`relative mt-3 ${ui.dividerList}`}>
              {data.rsvps.map(({ program, unit }) =>
                program && unit ? (
                  <Link
                    key={program.id}
                    to={`/u/${unit.slug}/programs/${program.id}`}
                    className={`${ui.row} flex items-center justify-between transition hover:bg-white`}
                  >
                    <div>
                      <p className="text-sm font-bold text-ssf-ink">{program.title}</p>
                      <p className="text-xs text-ssf-muted">
                        {unit.name}, {formatDate(program.date)} at {formatTime(program.start_time)}
                      </p>
                    </div>
                    <span className="rounded-full bg-ssf-green px-3 py-1 text-xs font-bold text-white">Going</span>
                  </Link>
                ) : null
              )}
            </div>
          )}
        </section>

        <section className={`relative overflow-hidden ${ui.panelSage}`}>
          <Orb tone="green" className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 opacity-80" />
          <h2 className="font-display relative flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><SectionMarker variant={1} />My Attendance History</h2>
          {data.attendanceHistory.length === 0 ? (
            <div className="relative mt-4 rounded-[18px] bg-white/60 px-4 py-8 text-center">
              <MosaicDissolve className="mx-auto mb-3 h-12 w-20" />
              <p className="text-sm font-medium text-ssf-ink">No confirmed attendances yet.</p>
            </div>
          ) : (
            <div className={`relative mt-3 ${ui.dividerList}`}>
              {data.attendanceHistory.map(({ attendance, program, unit }) =>
                program && unit ? (
                  <div key={attendance.id} className={`${ui.row} flex items-center justify-between`}>
                    <div>
                      <p className="text-sm font-bold text-ssf-ink">{program.title}</p>
                      <p className="text-xs text-ssf-muted">
                        {unit.name}, {formatDate(program.date)}
                      </p>
                    </div>
                    <span className="rounded-full bg-ssf-green px-3 py-1 text-xs font-bold text-white">Verified</span>
                  </div>
                ) : null
              )}
            </div>
          )}
        </section>
      </div>

      {/* My Points Log */}
      <section className={ui.panelBlush}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><SectionMarker variant={3} />My Points History</h2>
          <span className="text-xs text-ssf-ink/80">Points are awarded only by Unit Admins.</span>
        </div>

        {data.pointsHistory.length === 0 ? (
          <div className="mt-4 rounded-[18px] bg-white/60 px-4 py-8 text-center">
            <MosaicDissolve className="mx-auto mb-3 h-12 w-20" />
            <p className="text-sm font-medium text-ssf-ink">No points recorded yet.</p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[18px] bg-white/70">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/80 text-xs uppercase text-ssf-ink/80">
                <tr>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Unit</th>
                  <th className="px-4 py-3.5">Reason</th>
                  <th className="px-4 py-3.5">Source</th>
                  <th className="px-4 py-3.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="[&>tr:nth-child(even)]:bg-[#FBE3D0]/50">
                {data.pointsHistory.map((log) => (
                  <tr key={log.id} className="transition-colors hover:bg-white">
                    <td className="px-4 py-3.5 text-xs text-ssf-muted">{formatDate(log.created_at)}</td>
                    <td className="px-4 py-3.5 text-xs font-medium text-ssf-ink">{log.unit_name}</td>
                    <td className="px-4 py-3.5 text-xs text-ssf-ink">{log.reason}</td>
                    <td className="px-4 py-3.5 text-xs capitalize text-ssf-muted">{log.source_type}</td>
                    <td className="font-display px-4 py-3.5 text-right text-sm font-bold tabular-nums text-ssf-green">
                      +{log.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Account & Hub Directory Settings */}
      <section className="ssf-grain relative flex flex-col justify-between gap-4 overflow-hidden rounded-[28px] bg-[#F7DC9B] p-6 sm:flex-row sm:items-center sm:p-8">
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
