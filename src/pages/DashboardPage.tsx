import { Award, Calendar, CheckCircle2, FileBadge, History, Settings, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../components/LevelBadge';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { formatDate, formatTime } from '../lib/levels';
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

  useEffect(() => {
    api
      .getMyDashboardData()
      .then((res) => setData(res as unknown as DashboardData))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Loading your dashboard...</div>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-sm text-slate-600">
            Track your units, upcoming RSVPs, verified points, badges, and certificates.
          </p>
        </div>
        <Link
          to="/create-unit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <Sparkles className="h-4 w-4" />
          Create a Unit
        </Link>
      </div>

      {/* Created Units Status */}
      {data.createdUnits.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900">Units You Submitted</h2>
          <div className="mt-3 space-y-2.5">
            {data.createdUnits.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5"
              >
                <div>
                  <p className="font-bold text-slate-900">{u.name}</p>
                  <p className="text-xs text-slate-500">
                    /u/{u.slug} · {u.district}
                  </p>
                  {u.status === 'rejected' && u.rejection_reason && (
                    <p className="mt-1 text-xs font-medium text-rose-600">Reason: {u.rejection_reason}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold uppercase ${
                      u.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : u.status === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {u.status}
                  </span>
                  {u.status === 'rejected' && (
                    <Link to="/create-unit" className="text-xs font-semibold text-emerald-700 hover:underline">
                      Edit &amp; Resubmit
                    </Link>
                  )}
                  {u.status === 'approved' && (
                    <Link
                      to={`/u/${u.slug}/admin`}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                    >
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
        <h2 className="text-lg font-extrabold text-slate-900">My Units &amp; Points</h2>
        {data.memberships.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-sm text-slate-600">You have not joined any unit yet.</p>
            <Link to="/" className="mt-3 inline-block text-sm font-semibold text-emerald-700 hover:underline">
              Browse units →
            </Link>
          </div>
        ) : (
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            {data.memberships.map((m) => {
              const eligibleCert = m.level === 'Silver' || m.level === 'Gold';
              return (
                <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/u/${m.unit.slug}`}
                        className="text-lg font-extrabold text-slate-900 hover:text-emerald-700"
                      >
                        {m.unit.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {m.unit.district} · Role: <span className="capitalize">{m.role}</span> ({m.status})
                      </p>
                    </div>
                    <LevelBadge level={m.level} />
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
                    <div>
                      <p className="text-xs font-medium text-emerald-800">Verified Points</p>
                      <p className="text-2xl font-extrabold text-emerald-900">{m.total_points}</p>
                    </div>
                    <Trophy className="h-8 w-8 text-emerald-600" />
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">My Badges</p>
                    {m.badges.length === 0 ? (
                      <p className="mt-1 text-xs text-slate-500">Attend your first program to earn a badge!</p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.badges.map((b) => (
                          <AchievementBadge key={b.id} name={b.badge_name} />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <Link
                      to={`/u/${m.unit.slug}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Unit Hub
                    </Link>
                    {m.role === 'admin' && m.status === 'approved' && (
                      <Link
                        to={`/u/${m.unit.slug}/admin`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Unit Admin
                      </Link>
                    )}
                    {eligibleCert && (
                      <Link
                        to={`/certificate/${m.unit.slug}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                      >
                        <FileBadge className="h-3.5 w-3.5" />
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* My Upcoming RSVPs */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-extrabold text-slate-900">My Upcoming RSVPs</h2>
          </div>
          {data.rsvps.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No active RSVPs yet.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {data.rsvps.map(({ program, unit }) =>
                program && unit ? (
                  <Link
                    key={program.id}
                    to={`/u/${unit.slug}/programs/${program.id}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3 hover:border-emerald-300"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{program.title}</p>
                      <p className="text-xs text-slate-500">
                        {unit.name} · {formatDate(program.date)} at {formatTime(program.start_time)}
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      Going ✓
                    </span>
                  </Link>
                ) : null
              )}
            </div>
          )}
        </section>

        {/* Attendance History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-extrabold text-slate-900">My Attendance History</h2>
          </div>
          {data.attendanceHistory.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No confirmed attendances yet.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {data.attendanceHistory.map(({ attendance, program, unit }) =>
                program && unit ? (
                  <div
                    key={attendance.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{program.title}</p>
                      <p className="text-xs text-slate-500">
                        {unit.name} · {formatDate(program.date)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700">Verified ✓</span>
                  </div>
                ) : null
              )}
            </div>
          )}
        </section>
      </div>

      {/* My Points Log (Read-only) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-extrabold text-slate-900">My Points History</h2>
          </div>
          <span className="text-xs text-slate-500">
            Points are awarded only by Unit Admins (anti-cheat protected).
          </span>
        </div>

        {data.pointsHistory.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No points recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Unit</th>
                  <th className="py-2 pr-3">Reason</th>
                  <th className="py-2 pr-3">Source</th>
                  <th className="py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.pointsHistory.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-3 text-xs text-slate-500">{formatDate(log.created_at)}</td>
                    <td className="py-2.5 pr-3 text-xs font-medium text-slate-700">{log.unit_name}</td>
                    <td className="py-2.5 pr-3 text-xs text-slate-800">{log.reason}</td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                        {log.source_type}
                      </span>
                    </td>
                    <td className="py-2.5 text-right text-xs font-extrabold text-emerald-700">+{log.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-100 p-4 text-xs text-slate-600">
        <div className="flex items-center gap-2 font-bold text-slate-800">
          <Award className="h-4 w-4 text-emerald-600" />
          Rewards coming soon
        </div>
        <p className="mt-1">
          In V1, Silver (150+ pts) and Gold (300+ pts) members unlock downloadable certificates, Gold Priority seats on
          limited-seat programs, and unit feed shoutouts. Additional non-cash unit recognition features are planned for
          V2.
        </p>
      </section>
    </div>
  );
}
