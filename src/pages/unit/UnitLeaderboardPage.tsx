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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Loading leaderboard...</div>;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-6 w-6 text-amber-500" />
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{unit.name} Leaderboard</h2>
            <p className="text-sm text-slate-600">Points are verified by unit admins only.</p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              scope === 'month' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              scope === 'all' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            No leaderboard entries yet.
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.user_id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3 sm:items-center">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                    entry.rank === 1
                      ? 'bg-amber-100 text-amber-800'
                      : entry.rank === 2
                        ? 'bg-slate-200 text-slate-800'
                        : entry.rank === 3
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  #{entry.rank}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold text-slate-900">{entry.display_name}</p>
                    <LevelBadge level={entry.level} />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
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

              <div className="flex items-center justify-between border-t border-slate-100 pt-2 sm:border-0 sm:pt-0">
                <span className="text-xs font-medium text-slate-500 sm:hidden">
                  {scope === 'month' ? 'This Month' : 'All Time'}
                </span>
                <span className="text-lg font-extrabold text-emerald-700">{entry.points} pts</span>
              </div>
            </div>
          ))
        )}
      </div>
    </UnitShell>
  );
}
