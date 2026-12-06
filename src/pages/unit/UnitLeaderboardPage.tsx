import { Trophy } from 'lucide-react';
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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#465F4C]">Loading leaderboard...</div>;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Trophy className="h-6 w-6 text-[#356E3E]" />
          <div>
            <h2 className="font-display text-2xl font-bold text-[#245330]">{unit.name} Leaderboard</h2>
            <p className="text-sm text-[#465F4C]">Points are verified by unit admins only.</p>
          </div>
        </div>

        <div className="inline-flex rounded-full border border-[#D6DFC8] bg-white p-1">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              scope === 'month' ? 'bg-[#245330] text-white' : 'text-[#465F4C] hover:bg-[#DCE5CD]/50'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              scope === 'all' ? 'bg-[#245330] text-white' : 'text-[#465F4C] hover:bg-[#DCE5CD]/50'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {entries.length === 0 ? (
          <div className="rounded-[20px] border border-[#D6DFC8] bg-white p-10 text-center text-sm text-[#465F4C]">
            No leaderboard entries yet.
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.user_id}
              className="flex flex-col justify-between gap-3 rounded-[18px] border border-[#D6DFC8] bg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3.5 sm:items-center">
                <span
                  className={`font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                    entry.rank === 1
                      ? 'bg-[#F5ECD7] text-[#7C5D1A]'
                      : entry.rank <= 3
                        ? 'bg-[#DCE5CD] text-[#245330]'
                        : 'bg-[#ECF1E2] text-[#465F4C]'
                  }`}
                >
                  #{entry.rank}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold text-[#1B3B24]">{entry.display_name}</p>
                    <LevelBadge level={entry.level} />
                  </div>
                  <p className="mt-0.5 text-xs text-[#465F4C]">
                    {entry.programs_attended} program{entry.programs_attended === 1 ? '' : 's'} attended
                  </p>
                  {entry.badges.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {entry.badges.map((b) => (
                        <AchievementBadge key={b} name={b} />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#D6DFC8] pt-2.5 sm:border-0 sm:pt-0">
                <span className="text-xs font-medium text-[#465F4C] sm:hidden">
                  {scope === 'month' ? 'This Month' : 'All Time'}
                </span>
                <span className="font-display text-xl font-bold text-[#245330]">{entry.points} pts</span>
              </div>
            </div>
          ))
        )}
      </div>
    </UnitShell>
  );
}
