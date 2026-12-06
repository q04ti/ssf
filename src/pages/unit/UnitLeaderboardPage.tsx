import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { Sparkle } from '../../components/Motifs';
import { SectionHero } from '../../components/PageHeader';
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
      <SectionHero
        variant="sun"
        title={`${unit.name} Leaderboard`}
        subtitle="Points are verified and logged by unit admins only."
        actions={
        <div className="inline-flex rounded-[18px] bg-[#FFFCF6]/90 p-1 shadow-md">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`min-h-[38px] rounded-[14px] px-4 py-1.5 text-xs font-semibold transition-colors ${
              scope === 'month' ? 'bg-ssf-orange text-white' : 'text-ssf-muted hover:text-ssf-ink'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`min-h-[38px] rounded-[14px] px-4 py-1.5 text-xs font-semibold transition-colors ${
              scope === 'all' ? 'bg-ssf-orange text-white' : 'text-ssf-muted hover:text-ssf-ink'
            }`}
          >
            All Time
          </button>
        </div>
        }
      />

      {entries.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No leaderboard entries yet"
            description="Once members attend unit programs and admins mark attendance, standings appear here."
          />
        </div>
      ) : (
        <>
        <ol className="grid gap-4 sm:grid-cols-3" aria-label="Top three">
          {entries.slice(0, 3).map((entry, i) => {
            const tones = [
              'bg-gradient-to-br from-[#F7DC9B] to-[#E3A53B] sm:order-2 sm:-mt-4',
              'bg-gradient-to-br from-[#E3EDDD] to-[#BFD6BE] sm:order-1',
              'bg-gradient-to-br from-[#FBE3D0] to-[#F3B9A4] sm:order-3',
            ];
            return (
              <li
                key={entry.user_id}
                className={`ssf-grain relative overflow-hidden rounded-[28px] p-6 shadow-[0_14px_30px_-16px_rgba(122,74,12,0.45)] ${tones[i]}`}
              >
                <Sparkle className="pointer-events-none absolute right-4 top-4 h-5 w-5" color={i === 0 ? '#9C3A22' : '#FFFCF6'} />
                <p className="font-display text-5xl font-extrabold text-ssf-ink">#{entry.rank}</p>
                <p className="mt-2 break-words text-lg font-bold text-ssf-ink">{entry.display_name}</p>
                <p className="font-display mt-1 text-2xl font-bold tabular-nums text-ssf-ink">{entry.points} pts</p>
              </li>
            );
          })}
        </ol>
        <div className={`mt-6 overflow-x-auto ${ui.panel} !p-2`}>
          <table className="w-full text-left">
            <thead className="bg-[#FBEBD8] text-xs font-bold uppercase tracking-wider text-ssf-ink/80 [&_th:first-child]:rounded-l-[14px] [&_th:last-child]:rounded-r-[14px]">
              <tr>
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-4 py-3.5">Member</th>
                <th className="hidden px-4 py-3.5 sm:table-cell">Attended</th>
                <th className="px-5 py-3.5 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="[&>tr:nth-child(even)]:bg-[#FBEBD8]/50">
              {entries.map((entry) => (
                <tr key={entry.user_id} className="transition-colors hover:bg-[#FBE3D0]">
                  <td className="px-5 py-4 align-top">
                    <span
                      className={`font-display tabular-nums ${
                        entry.rank === 1
                          ? 'text-2xl font-extrabold text-ssf-green'
                          : 'text-sm font-bold text-ssf-muted'
                      }`}
                    >
                      #{entry.rank}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`break-words text-ssf-ink ${
                          entry.rank === 1 ? 'text-lg font-extrabold' : 'text-base font-bold'
                        }`}
                      >
                        {entry.display_name}
                      </span>
                      <LevelBadge level={entry.level} />
                    </div>
                    <p className="mt-0.5 text-xs text-ssf-muted sm:hidden">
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
                  <td className="hidden px-4 py-4 text-sm tabular-nums text-ssf-muted sm:table-cell">
                    {entry.programs_attended}
                  </td>
                  <td className="px-5 py-4 text-right align-top">
                    <span
                      className={`font-display tabular-nums text-ssf-green ${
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
        </>
      )}
    </UnitShell>
  );
}
