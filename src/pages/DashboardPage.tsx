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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#4A5D52]">Loading your dashboard...</div>;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F3D2E] sm:text-3xl">
            Welcome, {user?.full_name}
          </h1>
          <p className="mt-1 text-sm text-[#4A5D52]">
            Track your units, upcoming RSVPs, verified points, badges, and certificates.
          </p>
        </div>
        <Link
          to="/create-unit"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0F3D2E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B6B4A]"
        >
          <Sparkles className="h-4 w-4" />
          Create a Unit
        </Link>
      </div>

      {/* Created Units Status */}
      {data.createdUnits.length > 0 && (
        <section className="rounded-[20px] border border-[#E3E7DF] bg-white p-6">
          <h2 className="font-display text-lg font-bold text-[#0F3D2E]">Units You Submitted</h2>
          <div className="mt-4 space-y-3">
            {data.createdUnits.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3E7DF] bg-[#F7F5EF] p-4"
              >
                <div>
                  <p className="font-bold text-[#14261C]">{u.name}</p>
                  <p className="text-xs text-[#4A5D52]">
                    /u/{u.slug} · {u.district}
                  </p>
                  {u.status === 'rejected' && u.rejection_reason && (
                    <p className="mt-1 text-xs font-medium text-[#9B3B2B]">Reason: {u.rejection_reason}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                      u.status === 'approved'
                        ? 'bg-[#DCE8D5] text-[#0F3D2E]'
                        : 'bg-[#F5ECD7] text-[#7C5D1A]'
                    }`}
                  >
                    {u.status}
                  </span>
                  {u.status === 'rejected' && (
                    <Link to="/create-unit" className="text-xs font-semibold text-[#1B6B4A] hover:underline">
                      Edit &amp; Resubmit
                    </Link>
                  )}
                  {u.status === 'approved' && (
                    <Link
                      to={`/u/${u.slug}/admin`}
                      className="rounded-full bg-[#0F3D2E] px-3.5 py-1.5 text-xs font-semibold text-white"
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
        <h2 className="font-display text-xl font-bold text-[#0F3D2E]">My Units &amp; Points</h2>
        {data.memberships.length === 0 ? (
          <div className="mt-4 rounded-[20px] border border-[#E3E7DF] bg-white p-8 text-center">
            <p className="text-sm text-[#4A5D52]">You have not joined any unit yet.</p>
            <Link to="/" className="mt-3 inline-block text-sm font-semibold text-[#1B6B4A] hover:underline">
              Browse units →
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            {data.memberships.map((m) => {
              const eligibleCert = m.level === 'Silver' || m.level === 'Gold';
              return (
                <div key={m.id} className="rounded-[20px] border border-[#E3E7DF] bg-white p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/u/${m.unit.slug}`}
                        className="font-display text-xl font-bold text-[#0F3D2E] hover:text-[#1B6B4A]"
                      >
                        {m.unit.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#4A5D52]">
                        {m.unit.district} · Role: <span className="capitalize">{m.role}</span> ({m.status})
                      </p>
                    </div>
                    <LevelBadge level={m.level} />
                  </div>

                  <div className="mt-5 flex items-center justify-between rounded-2xl border border-[#C8D8BF] bg-[#DCE8D5]/60 px-5 py-4">
                    <div>
                      <p className="text-xs font-medium text-[#4A5D52]">Verified Points</p>
                      <p className="font-display text-3xl font-bold text-[#0F3D2E]">{m.total_points}</p>
                    </div>
                    <Trophy className="h-8 w-8 text-[#1B6B4A]" />
                  </div>

                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#4A5D52]">My Badges</p>
                    {m.badges.length === 0 ? (
                      <p className="mt-1.5 text-xs text-[#4A5D52]">Attend your first program to earn a badge!</p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.badges.map((b) => (
                          <AchievementBadge key={b.id} name={b.badge_name} />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-[#E3E7DF] pt-4">
                    <Link
                      to={`/u/${m.unit.slug}`}
                      className="rounded-full bg-[#DCE8D5] px-4 py-1.5 text-xs font-semibold text-[#0F3D2E] hover:bg-[#A8C3A0]/70"
                    >
                      Unit Hub
                    </Link>
                    {m.role === 'admin' && m.status === 'approved' && (
                      <Link
                        to={`/u/${m.unit.slug}/admin`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0F3D2E] px-4 py-1.5 text-xs font-semibold text-white"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Unit Admin
                      </Link>
                    )}
                    {eligibleCert && (
                      <Link
                        to={`/certificate/${m.unit.slug}`}
                        className="inline-flex items-center gap-1 rounded-full border border-[#DFC896] bg-[#F5ECD7] px-4 py-1.5 text-xs font-semibold text-[#7C5D1A] hover:bg-[#EFE2C2]"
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
        <section className="rounded-[20px] border border-[#E3E7DF] bg-white p-6">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#1B6B4A]" />
            <h2 className="font-display text-lg font-bold text-[#0F3D2E]">My Upcoming RSVPs</h2>
          </div>
          {data.rsvps.length === 0 ? (
            <p className="mt-3 text-sm text-[#4A5D52]">No active RSVPs yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.rsvps.map(({ program, unit }) =>
                program && unit ? (
                  <Link
                    key={program.id}
                    to={`/u/${unit.slug}/programs/${program.id}`}
                    className="flex items-center justify-between rounded-2xl border border-[#E3E7DF] bg-[#F7F5EF] p-3.5 transition hover:border-[#A8C3A0] hover:bg-white"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#14261C]">{program.title}</p>
                      <p className="text-xs text-[#4A5D52]">
                        {unit.name} · {formatDate(program.date)} at {formatTime(program.start_time)}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#DCE8D5] px-2.5 py-0.5 text-[11px] font-bold text-[#0F3D2E]">
                      Going ✓
                    </span>
                  </Link>
                ) : null
              )}
            </div>
          )}
        </section>

        {/* Attendance History */}
        <section className="rounded-[20px] border border-[#E3E7DF] bg-white p-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-[#1B6B4A]" />
            <h2 className="font-display text-lg font-bold text-[#0F3D2E]">My Attendance History</h2>
          </div>
          {data.attendanceHistory.length === 0 ? (
            <p className="mt-3 text-sm text-[#4A5D52]">No confirmed attendances yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {data.attendanceHistory.map(({ attendance, program, unit }) =>
                program && unit ? (
                  <div
                    key={attendance.id}
                    className="flex items-center justify-between rounded-2xl border border-[#E3E7DF] bg-[#F7F5EF] p-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#14261C]">{program.title}</p>
                      <p className="text-xs text-[#4A5D52]">
                        {unit.name} · {formatDate(program.date)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#1B6B4A]">Verified ✓</span>
                  </div>
                ) : null
              )}
            </div>
          )}
        </section>
      </div>

      {/* My Points Log (Read-only) */}
      <section className="rounded-[20px] border border-[#E3E7DF] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#1B6B4A]" />
            <h2 className="font-display text-lg font-bold text-[#0F3D2E]">My Points History</h2>
          </div>
          <span className="text-xs text-[#4A5D52]">
            Points are awarded only by Unit Admins (anti-cheat protected).
          </span>
        </div>

        {data.pointsHistory.length === 0 ? (
          <p className="mt-3 text-sm text-[#4A5D52]">No points recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3E7DF] text-xs uppercase text-[#4A5D52]">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Unit</th>
                  <th className="py-2.5 pr-3">Reason</th>
                  <th className="py-2.5 pr-3">Source</th>
                  <th className="py-2.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7DF]">
                {data.pointsHistory.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 pr-3 text-xs text-[#4A5D52]">{formatDate(log.created_at)}</td>
                    <td className="py-3 pr-3 text-xs font-medium text-[#14261C]">{log.unit_name}</td>
                    <td className="py-3 pr-3 text-xs text-[#14261C]">{log.reason}</td>
                    <td className="py-3 pr-3">
                      <span className="rounded-full bg-[#DCE8D5] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[#0F3D2E]">
                        {log.source_type}
                      </span>
                    </td>
                    <td className="font-display py-3 text-right text-sm font-bold text-[#0F3D2E]">+{log.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-[20px] border border-[#C8D8BF] bg-[#DCE8D5]/60 p-5 text-xs text-[#14261C]">
        <div className="flex items-center gap-2 font-bold text-[#0F3D2E]">
          <Award className="h-4 w-4 text-[#1B6B4A]" />
          Rewards coming soon
        </div>
        <p className="mt-1 text-[#4A5D52]">
          In V1, Silver (150+ pts) and Gold (300+ pts) members unlock downloadable certificates, Gold Priority seats on
          limited-seat programs, and unit feed shoutouts. Additional non-cash unit recognition features are planned for
          V2.
        </p>
      </section>
    </div>
  );
}
