import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { EmptyState, PageSkeleton } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';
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
    return <PageSkeleton rows={4} />;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[26px] font-extrabold text-[#111A14]">{unit.name} Leaderboard</h2>
          <p className="mt-1 text-[15px] text-[#4E5D53]">Points are verified and logged by unit admins only.</p>
        </div>

        <div className="inline-flex rounded-[10px] border border-[#DCE3DD] bg-white p-1">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`min-h-[38px] rounded-[8px] px-4 py-1.5 text-xs font-semibold transition-colors ${
              scope === 'month' ? 'bg-[#1B4D3E] text-white' : 'text-[#4E5D53] hover:text-[#111A14]'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`min-h-[38px] rounded-[8px] px-4 py-1.5 text-xs font-semibold transition-colors ${
              scope === 'all' ? 'bg-[#1B4D3E] text-white' : 'text-[#4E5D53] hover:text-[#111A14]'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No leaderboard entries yet"
            description="Once members attend unit programs and admins mark attendance, standings appear here."
          />
        </div>
      ) : (
        <div className={`mt-6 overflow-x-auto ${ui.panel}`}>
          <table className="w-full text-left">
            <thead className="border-b border-[#E7ECE8] bg-white text-xs font-bold uppercase tracking-wider text-[#4E5D53]">
              <tr>
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Member</th>
                <th className="hidden px-4 py-3.5 sm:table-cell">Attended</th>
                <th className="px-5 py-3.5 text-right">Points</th>
              </tr>
            </thead>
            <tbody className={ui.dividerList}>
              {entries.map((entry) => (
                <tr key={entry.user_id} className="transition-colors hover:bg-[#F7F9F7]">
                  <td className="px-5 py-4 align-top">
                    <span
                      className={`font-display tabular-nums ${
                        entry.rank === 1
                          ? 'text-2xl font-extrabold text-[#1B4D3E]'
                          : 'text-sm font-bold text-[#4E5D53]'
                      }`}
                    >
                      #{entry.rank}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`break-words text-[#111A14] ${
                          entry.rank === 1 ? 'text-lg font-extrabold' : 'text-base font-bold'
                        }`}
                      >
                        {entry.display_name}
                      </span>
                      <LevelBadge level={entry.level} />
                    </div>
                    <p className="mt-0.5 text-xs text-[#4E5D53] sm:hidden">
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
                  <td className="hidden px-4 py-4 text-sm tabular-nums text-[#4E5D53] sm:table-cell">
                    {entry.programs_attended}
                  </td>
                  <td className="px-5 py-4 text-right align-top">
                    <span
                      className={`font-display tabular-nums text-[#1B4D3E] ${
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
