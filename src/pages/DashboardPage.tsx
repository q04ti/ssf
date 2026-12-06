import { Award, FileBadge, Plus, Settings, Trophy } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../components/LevelBadge';
import { EmptyState, ErrorNotice, PageSkeleton } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate, formatTime } from '../lib/levels';
import { ui } from '../lib/ui';
import type { Badge, MemberLevel, PointLogEntry, Program, Unit, UnitMember } from '../types';

interface DashboardData {
  memberships: Array<
    UnitMember & {
      unit: Unit;
      total_points: number;
      level: MemberLevel;
      badges: Badge[];
    }
  >;
  createdUnits: Unit[];
  rsvps: Array<{ rsvp: unknown; program?: Program; unit?: Unit }>;
  pointsHistory: Array<PointLogEntry & { unit_name?: string }>;
  attendanceHistory: Array<{ attendance: { id: string; marked_at: string }; program?: Program; unit?: Unit }>;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getMyDashboardData();
      setData(res as unknown as DashboardData);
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

  return (
    <main className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      <div className={`flex flex-wrap items-center justify-between gap-4 ${ui.sectionHeader} pb-6`}>
        <div>
          <h1 className="font-display break-words text-[30px] font-extrabold text-[#111A14]">
            Welcome, {user?.full_name}
          </h1>
          <p className="mt-1 text-[15px] text-[#4E5D53]">
            Track your units, upcoming RSVPs, verified points, badges, and certificates.
          </p>
        </div>
        <Link to="/create-unit" className={ui.btnPrimary}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create a Unit
        </Link>
      </div>

      {/* Created Units Status */}
      {data.createdUnits.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-extrabold text-[#111A14]">Units You Submitted</h2>
          <div className={`mt-3 ${ui.dividerList} border-y border-[#E7ECE8]`}>
            {data.createdUnits.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-bold text-[#111A14]">{u.name}</p>
                  <p className="text-xs text-[#4E5D53]">
                    /u/{u.slug}, {u.district}
                  </p>
                  {u.status === 'rejected' && u.rejection_reason && (
                    <p className="mt-1 text-xs font-medium text-[#992B2B]">Reason: {u.rejection_reason}</p>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${
                      u.status === 'approved'
                        ? 'border-[#B6C7BC] bg-[#F7F9F7] text-[#1B4D3E]'
                        : 'border-[#DEC88D] bg-[#FBF7EB] text-[#705412]'
                    }`}
                  >
                    {u.status}
                  </span>
                  {u.status === 'rejected' && (
                    <Link to="/create-unit" className="text-xs font-semibold text-[#1B4D3E] hover:underline">
                      Edit and Resubmit
                    </Link>
                  )}
                  {u.status === 'approved' && (
                    <Link to={`/u/${u.slug}/admin`} className={ui.btnPrimary}>
                      Manage Unit
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* My Units, Points & Badges */}
      <section>
        <h2 className="font-display text-[26px] font-extrabold text-[#111A14]">My Units and Points</h2>
        {data.memberships.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="You have not joined a unit yet"
              description="Browse active units in Kerala and send a membership request to earn attendance points and badges."
              action={
                <Link to="/" className={ui.btnPrimary}>
                  Browse units
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {data.memberships.map((m) => {
              const eligibleCert = m.level === 'Silver' || m.level === 'Gold';
              return (
                <div key={m.id} className={`${ui.panel} p-6`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/u/${m.unit.slug}`}
                        className="font-display text-xl font-extrabold text-[#111A14] hover:text-[#1B4D3E]"
                      >
                        {m.unit.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#4E5D53]">
                        {m.unit.district}, <span className="capitalize">{m.role}</span> ({m.status})
                      </p>
                    </div>
                    <LevelBadge level={m.level} />
                  </div>

                  <div className="mt-5 flex items-center justify-between border-y border-[#E7ECE8] py-4">
                    <div>
                      <p className="font-display text-3xl font-extrabold tabular-nums text-[#1B4D3E]">
                        {m.total_points}
                      </p>
                      <p className="text-xs font-medium text-[#4E5D53]">Verified Points</p>
                    </div>
                    <Trophy className="h-7 w-7 text-[#1B4D3E]" aria-hidden="true" />
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#4E5D53]">My Badges</p>
                    {m.badges.length === 0 ? (
                      <p className="mt-1.5 text-xs text-[#4E5D53]">Attend your first program to earn a badge.</p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.badges.map((b) => (
                          <AchievementBadge key={b.id} name={b.badge_name} />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#E7ECE8] pt-4">
                    <Link to={`/u/${m.unit.slug}`} className={ui.btnSecondary}>
                      Unit Hub
                    </Link>
                    {m.role === 'admin' && m.status === 'approved' && (
                      <Link to={`/u/${m.unit.slug}/admin`} className={ui.btnPrimary}>
                        <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                        Unit Admin
                      </Link>
                    )}
                    {eligibleCert && (
                      <Link
                        to={`/certificate/${m.unit.slug}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[#DEC88D] bg-[#FBF7EB] px-4 py-2 text-xs font-semibold text-[#705412] hover:border-[#705412]"
                      >
                        <FileBadge className="h-3.5 w-3.5" aria-hidden="true" />
                        Download {m.level} Certificate
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Open Two-Column Split for RSVPs & Attendance */}
      <div className="grid gap-10 border-t border-[#E7ECE8] pt-10 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-xl font-extrabold text-[#111A14]">My Upcoming RSVPs</h2>
          {data.rsvps.length === 0 ? (
            <p className="mt-3 text-sm text-[#4E5D53]">No active RSVPs yet.</p>
          ) : (
            <div className={`mt-3 ${ui.dividerList} border-y border-[#E7ECE8]`}>
              {data.rsvps.map(({ program, unit }) =>
                program && unit ? (
                  <Link
                    key={program.id}
                    to={`/u/${unit.slug}/programs/${program.id}`}
                    className="flex items-center justify-between py-3.5 transition-colors hover:bg-[#F7F9F7]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#111A14]">{program.title}</p>
                      <p className="text-xs text-[#4E5D53]">
                        {unit.name}, {formatDate(program.date)} at {formatTime(program.start_time)}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#1B4D3E]">Going</span>
                  </Link>
                ) : null
              )}
            </div>
          )}
        </section>

        <section>
          <h2 className="font-display text-xl font-extrabold text-[#111A14]">My Attendance History</h2>
          {data.attendanceHistory.length === 0 ? (
            <p className="mt-3 text-sm text-[#4E5D53]">No confirmed attendances yet.</p>
          ) : (
            <div className={`mt-3 ${ui.dividerList} border-y border-[#E7ECE8]`}>
              {data.attendanceHistory.map(({ attendance, program, unit }) =>
                program && unit ? (
                  <div key={attendance.id} className="flex items-center justify-between py-3.5">
                    <div>
                      <p className="text-sm font-bold text-[#111A14]">{program.title}</p>
                      <p className="text-xs text-[#4E5D53]">
                        {unit.name}, {formatDate(program.date)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#1B4D3E]">Verified</span>
                  </div>
                ) : null
              )}
            </div>
          )}
        </section>
      </div>

      {/* My Points Log */}
      <section className="border-t border-[#E7ECE8] pt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold text-[#111A14]">My Points History</h2>
          <span className="text-xs text-[#4E5D53]">Points are awarded only by Unit Admins.</span>
        </div>

        {data.pointsHistory.length === 0 ? (
          <p className="mt-3 text-sm text-[#4E5D53]">No points recorded yet.</p>
        ) : (
          <div className={`mt-4 overflow-x-auto ${ui.panel}`}>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7ECE8] bg-white text-xs uppercase text-[#4E5D53]">
                <tr>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Unit</th>
                  <th className="px-4 py-3.5">Reason</th>
                  <th className="px-4 py-3.5">Source</th>
                  <th className="px-4 py-3.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className={ui.dividerList}>
                {data.pointsHistory.map((log) => (
                  <tr key={log.id} className="transition-colors hover:bg-[#F7F9F7]">
                    <td className="px-4 py-3.5 text-xs text-[#4E5D53]">{formatDate(log.created_at)}</td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#111A14]">{log.unit_name}</td>
                    <td className="px-4 py-3.5 text-xs text-[#111A14]">{log.reason}</td>
                    <td className="px-4 py-3.5 text-xs capitalize text-[#4E5D53]">{log.source_type}</td>
                    <td className="font-display px-4 py-3.5 text-right text-sm font-bold tabular-nums text-[#1B4D3E]">
                      +{log.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="border-t border-[#E7ECE8] pt-6 text-xs text-[#4E5D53]">
        <div className="flex items-center gap-2 font-bold text-[#111A14]">
          <Award className="h-4 w-4 text-[#1B4D3E]" aria-hidden="true" />
          Rewards coming soon
        </div>
        <p className="mt-1">
          Silver (150+ pts) and Gold (300+ pts) members unlock downloadable certificates, Gold Priority seats on
          limited-seat programs, and unit feed shoutouts.
        </p>
      </section>
    </main>
  );
}
