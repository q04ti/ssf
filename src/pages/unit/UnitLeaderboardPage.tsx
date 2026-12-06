import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import type { LeaderboardEntry } from '../../types';

export function UnitLeaderboardPage() {
  const { slug } = useParams();
  const { unit, loading } = useUnit(slug);
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    if (!unit) return;
    api.getLeaderboard(unit.id, scope).then(setEntries);
  }, [unit, scope]);

  if (loading || !unit) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-64 rounded-[16px] bg-[#F5F8F4]" />
      </div>
    );
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">{unit.name} Leaderboard</h2>
          <p className="mt-1 text-[15px] text-[#465F4C]">Points are verified and logged by unit admins only.</p>
        </div>

        <div className="inline-flex rounded-[12px] border border-[#D6DFC8] bg-white p-1">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`min-h-[38px] rounded-[9px] px-4 py-1.5 text-xs font-semibold transition duration-150 ${
              scope === 'month' ? 'bg-[#245330] text-white' : 'text-[#465F4C] hover:text-[#14261B]'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`min-h-[38px] rounded-[9px] px-4 py-1.5 text-xs font-semibold transition duration-150 ${
              scope === 'all' ? 'bg-[#245330] text-white' : 'text-[#465F4C] hover:text-[#14261B]'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="mt-6 rounded-[16px] border border-[#D6DFC8] bg-white p-10 text-center text-sm text-[#465F4C]">
          No leaderboard entries yet.
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-[16px] border border-[#D6DFC8] bg-white shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
          <table className="w-full text-left">
            <thead className="border-b border-[#E5EAE6] bg-white text-xs font-bold uppercase tracking-wider text-[#465F4C]">
              <tr>
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Member</th>
                <th className="hidden px-4 py-3.5 sm:table-cell">Attended</th>
                <th className="px-5 py-3.5 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAE6]">
              {entries.map((entry) => (
                <tr key={entry.user_id} className="transition duration-150 hover:bg-[#F5F8F4]">
                  <td className="px-5 py-4 align-top">
                    <span
                      className={`font-display tabular-nums ${
                        entry.rank === 1
                          ? 'text-2xl font-extrabold text-[#245330]'
                          : 'text-sm font-bold text-[#465F4C]'
                      }`}
                    >
                      #{entry.rank}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`text-[#14261B] ${
                          entry.rank === 1 ? 'text-lg font-extrabold' : 'text-base font-bold'
                        }`}
                      >
                        {entry.display_name}
                      </span>
                      <LevelBadge level={entry.level} />
                    </div>
                    <p className="mt-0.5 text-xs text-[#465F4C] sm:hidden">
                      {entry.programs_attended} program{entry.programs_attended === 1 ? '' : 's'} attended
                    </p>
                    {entry.badges.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {entry.badges.map((b) => (
                          <AchievementBadge key={b} name={b} />
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="hidden px-4 py-4 text-sm tabular-nums text-[#465F4C] sm:table-cell">
                    {entry.programs_attended}
                  </td>
                  <td className="px-5 py-4 text-right align-top">
                    <span
                      className={`font-display tabular-nums text-[#245330] ${
                        entry.rank === 1 ? 'text-2xl font-extrabold' : 'text-lg font-bold'
                      }`}
                    >
                      {entry.points} pts
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </UnitShell>
  );
}
