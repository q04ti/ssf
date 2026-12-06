import { Award, FileBadge, Plus, Settings, Trophy } from 'lucide-react';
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
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <div className="h-10 w-64 rounded-lg bg-[#EEF2EC]" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="h-56 rounded-[16px] bg-[#F5F8F4]" />
          <div className="h-56 rounded-[16px] bg-[#F5F8F4]" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5EAE6] pb-6">
        <div>
          <h1 className="font-display text-[32px] font-extrabold text-[#14261B]">
            Welcome, {user?.full_name}
          </h1>
          <p className="mt-1 text-[15px] text-[#465F4C]">
            Track your units, upcoming RSVPs, verified points, badges, and certificates.
          </p>
        </div>
        <Link
          to="/create-unit"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
        >
          <Plus className="h-4 w-4" />
          Create a Unit
        </Link>
      </div>

      {/* Created Units Status — open list */}
      {data.createdUnits.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-extrabold text-[#14261B]">Units You Submitted</h2>
          <div className="mt-3 divide-y divide-[#E5EAE6] border-y border-[#E5EAE6]">
            {data.createdUnits.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-bold text-[#14261B]">{u.name}</p>
                  <p className="text-xs text-[#465F4C]">
                    /u/{u.slug}, {u.district}
                  </p>
                  {u.status === 'rejected' && u.rejection_reason && (
                    <p className="mt-1 text-xs font-medium text-[#9B3B2B]">Reason: {u.rejection_reason}</p>
                  )}
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold uppercase ${
                      u.status === 'approved'
                        ? 'border-[#B6C89F] bg-white text-[#245330]'
                        : 'border-[#D8C284] bg-white text-[#7A5C12]'
                    }`}
                  >
                    {u.status}
                  </span>
                  {u.status === 'rejected' && (
                    <Link to="/create-unit" className="text-xs font-semibold text-[#356E3E] hover:underline">
                      Edit and Resubmit
                    </Link>
                  )}
                  {u.status === 'approved' && (
                    <Link
                      to={`/u/${u.slug}/admin`}
                      className="inline-flex min-h-[44px] items-center rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)]"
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

      {/* My Units, Points & Badges (Primary cards) */}
      <section>
        <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">My Units and Points</h2>
        {data.memberships.length === 0 ? (
          <div className="mt-4 rounded-[16px] border border-[#D6DFC8] bg-white p-8 text-center">
            <p className="text-sm text-[#465F4C]">You have not joined any unit yet.</p>
            <Link to="/" className="mt-3 inline-block text-sm font-semibold text-[#356E3E] hover:underline">
              Browse units
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {data.memberships.map((m) => {
              const eligibleCert = m.level === 'Silver' || m.level === 'Gold';
              return (
                <div
                  key={m.id}
                  className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/u/${m.unit.slug}`}
                        className="font-display text-xl font-extrabold text-[#14261B] hover:text-[#245330]"
                      >
                        {m.unit.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-[#465F4C]">
                        {m.unit.district}, <span className="capitalize">{m.role}</span> ({m.status})
                      </p>
                    </div>
                    <LevelBadge level={m.level} />
                  </div>

                  <div className="mt-5 flex items-center justify-between border-y border-[#E5EAE6] py-4">
                    <div>
                      <p className="font-display text-3xl font-extrabold tabular-nums text-[#245330]">
                        {m.total_points}
                      </p>
                      <p className="text-xs font-medium text-[#465F4C]">Verified Points</p>
                    </div>
                    <Trophy className="h-7 w-7 text-[#356E3E]" />
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#465F4C]">My Badges</p>
                    {m.badges.length === 0 ? (
                      <p className="mt-1.5 text-xs text-[#465F4C]">Attend your first program to earn a badge.</p>
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.badges.map((b) => (
                          <AchievementBadge key={b.id} name={b.badge_name} />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2.5 border-t border-[#E5EAE6] pt-4">
                    <Link
                      to={`/u/${m.unit.slug}`}
                      className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#14261B] hover:border-[#245330]"
                    >
                      Unit Hub
                    </Link>
                    {m.role === 'admin' && m.status === 'approved' && (
                      <Link
                        to={`/u/${m.unit.slug}/admin`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)]"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Unit Admin
                      </Link>
                    )}
                    {eligibleCert && (
                      <Link
                        to={`/certificate/${m.unit.slug}`}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[#D8C284] bg-white px-4 py-2 text-xs font-semibold text-[#7A5C12] hover:border-[#7A5C12]"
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

      {/* Open Two-Column Split for RSVPs & Attendance */}
      <div className="grid gap-10 border-t border-[#E5EAE6] pt-10 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-xl font-extrabold text-[#14261B]">My Upcoming RSVPs</h2>
          {data.rsvps.length === 0 ? (
            <p className="mt-3 text-sm text-[#465F4C]">No active RSVPs yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-[#E5EAE6] border-y border-[#E5EAE6]">
              {data.rsvps.map(({ program, unit }) =>
                program && unit ? (
                  <Link
                    key={program.id}
                    to={`/u/${unit.slug}/programs/${program.id}`}
                    className="flex items-center justify-between py-3.5 transition hover:bg-[#F5F8F4]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#14261B]">{program.title}</p>
                      <p className="text-xs text-[#465F4C]">
                        {unit.name}, {formatDate(program.date)} at {formatTime(program.start_time)}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#245330]">Going ✓</span>
                  </Link>
                ) : null
              )}
            </div>
          )}
        </section>

        <section>
          <h2 className="font-display text-xl font-extrabold text-[#14261B]">My Attendance History</h2>
          {data.attendanceHistory.length === 0 ? (
            <p className="mt-3 text-sm text-[#465F4C]">No confirmed attendances yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-[#E5EAE6] border-y border-[#E5EAE6]">
              {data.attendanceHistory.map(({ attendance, program, unit }) =>
                program && unit ? (
                  <div key={attendance.id} className="flex items-center justify-between py-3.5">
                    <div>
                      <p className="text-sm font-bold text-[#14261B]">{program.title}</p>
                      <p className="text-xs text-[#465F4C]">
                        {unit.name}, {formatDate(program.date)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#356E3E]">Verified ✓</span>
                  </div>
                ) : null
              )}
            </div>
          )}
        </section>
      </div>

      {/* My Points Log (Clean table) */}
      <section className="border-t border-[#E5EAE6] pt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-extrabold text-[#14261B]">My Points History</h2>
          <span className="text-xs text-[#465F4C]">
            Points are awarded only by Unit Admins.
          </span>
        </div>

        {data.pointsHistory.length === 0 ? (
          <p className="mt-3 text-sm text-[#465F4C]">No points recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[16px] border border-[#D6DFC8] bg-white shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5EAE6] bg-white text-xs uppercase text-[#465F4C]">
                <tr>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Unit</th>
                  <th className="px-4 py-3.5">Reason</th>
                  <th className="px-4 py-3.5">Source</th>
                  <th className="px-4 py-3.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAE6]">
                {data.pointsHistory.map((log) => (
                  <tr key={log.id} className="transition hover:bg-[#F5F8F4]">
                    <td className="px-4 py-3.5 text-xs text-[#465F4C]">{formatDate(log.created_at)}</td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#14261B]">{log.unit_name}</td>
                    <td className="px-4 py-3.5 text-xs text-[#14261B]">{log.reason}</td>
                    <td className="px-4 py-3.5 text-xs capitalize text-[#465F4C]">{log.source_type}</td>
                    <td className="font-display px-4 py-3.5 text-right text-sm font-bold tabular-nums text-[#245330]">
                      +{log.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="border-t border-[#E5EAE6] pt-6 text-xs text-[#465F4C]">
        <div className="flex items-center gap-2 font-bold text-[#14261B]">
          <Award className="h-4 w-4 text-[#245330]" />
          Rewards coming soon
        </div>
        <p className="mt-1">
          Silver (150+ pts) and Gold (300+ pts) members unlock downloadable certificates, Gold Priority seats on
          limited-seat programs, and unit feed shoutouts.
        </p>
      </section>
    </div>
  );
}
