import { t } from '../../lib/i18n';
import { Crown } from 'lucide-react';

/** Soft gold, silver and bronze wash behind the top three rows, so the ranking reads at a glance on a phone. */
const MEDAL_WASH: Record<number, string> = {
  1: 'bg-gradient-to-r from-amber-300/25 via-amber-300/5 to-transparent',
  2: 'bg-gradient-to-r from-slate-300/30 via-slate-300/5 to-transparent',
  3: 'bg-gradient-to-r from-orange-300/25 via-orange-300/5 to-transparent',
};
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { Avatar } from '../../components/Avatar';
import { RankBadge } from '../../components/RankBadge';
import { RollingNumber } from '../../components/RollingNumber';
import { StreakFlame } from '../../components/StreakFlame';
import { TierRing } from '../../components/TierRing';
import { YouTag } from '../../components/DayPill';
import { SectionHero } from '../../components/PageHeader';
import { LeaderboardSkeleton, SectionHeroSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { EmptyState, ErrorNotice, UnitLoadError } from '../../components/StateViews';
import { NoPoints } from '../../components/Illustrations';
import { UnitSection } from '../../components/UnitLayout';
import { useAuth } from '../../context/AuthContext';
import { useInView } from '../../hooks/useMotion';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { useSwr } from '../../hooks/useSwr';
import { unitKeys } from '../../lib/unitQueries';
import { canRunHeavyMotion, haptic, prefersReducedMotion, useCanRunHeavyMotion } from '../../lib/motion';
import { getTierProgress } from '../../lib/tier';
import { useOnRefresh } from '../../lib/refresh';
import { ui } from '../../lib/ui';
import type { LeaderboardEntry } from '../../types';

const Confetti = lazy(() => import('../../components/Confetti'));
const MILESTONES = [100, 50, 25, 10];

const EMPTY_ENTRIES: LeaderboardEntry[] = [];

export function UnitLeaderboardPage() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const { user } = useAuth();
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [attempt, setAttempt] = useState(0);
  useOnRefresh(() => setAttempt((n) => n + 1));
  const [confetti, setConfetti] = useState(false);
  const [milestoneText, setMilestoneText] = useState('');
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const podiumRef = useRef<HTMLOListElement>(null);
  const podiumInView = useInView(podiumRef);
  const lastTops = useRef(new Map<string, number>());
  const sheen = useCanRunHeavyMotion();

  const boardKey = unit ? unitKeys.leaderboard(unit.id, scope) : null;
  const { data: boardData, error: dataError } = useSwr(
    boardKey,
    () => api.getLeaderboard((unit as { id: string }).id, scope),
    'Failed to load leaderboard',
    attempt,
  );
  // Keep the previous scope's rows on screen while the other scope loads (no skeleton flash on toggle).
  const [lastBoard, setLastBoard] = useState<{ unitId: string; data: LeaderboardEntry[] } | null>(null);
  if (boardData && unit && (lastBoard?.data !== boardData || lastBoard.unitId !== unit.id)) {
    setLastBoard({ unitId: unit.id, data: boardData });
  }
  const shown = boardData ?? (lastBoard && unit && lastBoard.unitId === unit.id ? lastBoard.data : undefined);
  const entries = shown ?? EMPTY_ENTRIES;

  // Milestone confetti: own programs_attended exactly at 10, 25, 50 or 100, once ever per milestone (localStorage).
  const celebrate = useCallback((list: LeaderboardEntry[]) => {
    if (!unit || !user) return;
    const mine = list.find((e) => e.user_id === user.id);
    const hit = mine ? MILESTONES.find((m) => mine.programs_attended === m) : undefined;
    if (!hit) return;
    const key = `ssf-milestone:${unit.id}:${user.id}:${hit}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, '1');
    } catch {
      // Storage can be blocked. Skip the celebration rather than repeat it on every visit.
      return;
    }
    setMilestoneText(`Milestone reached: ${hit} programs attended.`);
    setConfetti(true);
    haptic([10, 40, 10]);
  }, [unit, user]);
  // Re-evaluated from stored entries when the user arrives after the response, without refetching.
  // The localStorage key keeps it once per milestone.
  // Skipped while the stored entries belong to another unit (page kept mounted across a slug change).
  const entriesUnitId = boardData && unit ? unit.id : undefined;
  useEffect(() => {
    if (!unit || entriesUnitId !== unit.id) return;
    const t = window.setTimeout(() => celebrate(entries), 0);
    return () => window.clearTimeout(t);
  }, [celebrate, entries, entriesUnitId, unit]);


  // FLIP reorder: rows slide from their previous offset to the new one with transform only.
  // Offsets are kept in a ref so they survive the skeleton shown between scope changes.
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const rows = Array.from(body.querySelectorAll<HTMLElement>('tr[data-flip]'));
    const next = new Map<string, number>();
    const animate = !prefersReducedMotion() && canRunHeavyMotion();
    for (const row of rows) {
      const id = row.dataset.flip as string;
      const top = row.offsetTop;
      next.set(id, top);
      const prev = lastTops.current.get(id);
      if (!animate || prev === undefined || Math.abs(prev - top) < 2) continue;
      row.style.transition = 'none';
      row.style.transform = `translateY(${prev - top}px)`;
      void row.offsetHeight;
      row.style.transition = 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)';
      row.style.transform = '';
    }
    lastTops.current = next;
  }, [entries, boardKey]);

  const endConfetti = useCallback(() => setConfetti(false), []);

  if (error || (!loading && !unit)) {
    return <UnitLoadError message={error || 'Unit not found.'} onRetry={() => void reload()} />;
  }
  if (loading || !unit) {
    return (
      <UnitShellSkeleton>
        <SectionHeroSkeleton />
        <LeaderboardSkeleton />
      </UnitShellSkeleton>
    );
  }
  const ready = shown !== undefined;

  return (
    <UnitSection>
      <SectionHero
        variant="sun"
        title={`${unit.name} Leaderboard`}
        subtitle="Points are verified and logged by unit admins only."
        actions={
        <div className="inline-flex rounded-2xl bg-white p-1 ">
          <button
            type="button"
            onClick={() => setScope('month')}
            className={`min-h-[44px] sm:min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors ${
              scope === 'month' ? 'ssf-pill-active bg-ssf-blue text-white' : 'text-ssf-muted hover:text-ssf-ink'
            }`}
          >
            This Month
          </button>
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`min-h-[44px] sm:min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors ${
              scope === 'all' ? 'ssf-pill-active bg-ssf-blue text-white' : 'text-ssf-muted hover:text-ssf-ink'
            }`}
          >
            All Time
          </button>
        </div>
        }
      />

      <p role="status" className="sr-only">{milestoneText}</p>
      {confetti && (
        <Suspense fallback={null}>
          <Confetti onDone={endConfetti} />
        </Suspense>
      )}

{dataError ? (
        <div className="mt-6">
          <ErrorNotice
            message={dataError}
            onRetry={() => {
              setAttempt((n) => n + 1);
            }}
          />
        </div>
      ) : !ready ? (
        <LeaderboardSkeleton />
      ) : entries.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            illustration={<NoPoints />}
            title="No leaderboard entries yet"
            description="Once members attend unit programs and admins mark attendance, standings appear here."
          />
        </div>
      ) : (
        <>
        <ol ref={podiumRef} className="hidden gap-3 sm:grid sm:grid-cols-3" aria-hidden="true">
          {entries.slice(0, 3).map((entry, i) => {
            const tones = [
              'border-amber-300/70 bg-gradient-to-b from-amber-300/25 via-ssf-card to-ssf-card shadow-[0_14px_34px_-14px_rgba(245,158,11,0.55)] sm:order-2',
              'border-slate-300/80 bg-gradient-to-b from-slate-300/30 via-ssf-card to-ssf-card sm:order-1',
              'border-orange-300/70 bg-gradient-to-b from-orange-300/25 via-ssf-card to-ssf-card sm:order-3',
            ];
            return (
              <li
                key={entry.user_id}
                className={`relative overflow-hidden rounded-2xl border p-4 ${tones[i]} ${entry.user_id === user?.id ? 'ring-2 ring-ssf-green' : ''} ${sheen ? `ssf-sheen ${podiumInView ? 'ssf-sheen-run' : ''}` : ''}`}
              >
                <div className="flex items-center gap-3">
                  <RankBadge rank={entry.rank} className="!h-10 !w-10 !text-base" />
                  <TierRing totalPoints={entry.total_points} size={44}>
                    <Avatar name={entry.display_name} />
                  </TierRing>
                </div>
                <p className="mt-2 break-words text-base font-bold text-ssf-ink">
                  {entry.display_name}
                  {entry.user_id === user?.id && <span className="ml-2 align-middle"><YouTag /></span>}
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-ssf-ink"><RollingNumber value={entry.points} /> <span className="text-sm font-medium text-ssf-muted">pts</span></p>
              </li>
            );
          })}
        </ol>
        <div className={`mt-4 overflow-x-auto ${ui.panel} !p-1.5 sm:!p-2`}>
          <table className="w-full text-left">
            <thead className="bg-ssf-subtle text-xs font-bold uppercase tracking-wider text-ssf-ink/80">
              <tr>
                <th className="px-3 py-2.5 sm:px-5 sm:py-3.5">{t('Rank')}</th>
                <th className="px-2 py-2.5 sm:px-4 sm:py-3.5">{t('Member')}</th>
                <th className="hidden px-4 py-3.5 sm:table-cell">{t('Attended')}</th>
                <th className="px-3 py-2.5 text-right sm:px-5 sm:py-3.5">{t('Points')}</th>
              </tr>
            </thead>
            <tbody ref={bodyRef} className="[&>tr:nth-child(even)]:bg-ssf-subtle">
              {entries.map((entry) => (
                <tr
                  key={entry.user_id}
                  data-flip={entry.user_id}
                  className={`transition-colors hover:bg-ssf-blue-tint ${entry.user_id === user?.id ? '!bg-ssf-green/10' : ''} ${MEDAL_WASH[entry.rank] ?? ''}`}
                >
                  <td className="px-3 py-2 align-middle sm:px-5 sm:py-4 sm:align-top">
                    <RankBadge rank={entry.rank} />
                  </td>
                  <td className="min-w-0 max-w-0 px-2 py-2 sm:max-w-none sm:px-4 sm:py-4">
                    <div className="flex items-center gap-2.5 sm:items-start sm:gap-3">
                    <TierRing totalPoints={entry.total_points}>
                      <Avatar name={entry.display_name} />
                    </TierRing>
                    <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2 sm:flex-wrap sm:gap-2.5">
                      {entry.rank === 1 && <Crown className="h-4 w-4 shrink-0 text-amber-500 drop-shadow-[0_1px_2px_rgba(245,158,11,0.5)] sm:h-5 sm:w-5" aria-label="Rank 1" />}
                      <span
                        className={`min-w-0 line-clamp-2 break-words text-ssf-ink sm:line-clamp-none ${
                          entry.rank === 1 ? 'text-base font-extrabold sm:text-lg' : 'text-sm font-bold sm:text-base'
                        }`}
                      >
                        {entry.display_name}
                      </span>
                      {entry.user_id === user?.id && <YouTag />}
                      <span className="hidden items-center gap-2.5 sm:inline-flex"><LevelBadge level={entry.level} /><StreakFlame weeks={entry.streak} /></span>
                    </div>
                    {getTierProgress(entry.total_points).label && (
                      <p className="mt-0.5 hidden text-[11px] font-medium tabular-nums text-ssf-muted sm:block">
                        {getTierProgress(entry.total_points).label}
                      </p>
                    )}
                    {entry.badges.length > 0 && (
                      <div className="mt-2 hidden flex-wrap gap-1.5 sm:flex">
                        {entry.badges.map((b) => (
                          <AchievementBadge key={b} name={b} />
                        ))}
                      </div>
                    )}
                    </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-4 text-sm tabular-nums text-ssf-muted sm:table-cell">
                    {entry.programs_attended}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right align-middle sm:px-5 sm:py-4 sm:align-top">
                    <span
                      className={`tabular-nums text-ssf-green ${
                        entry.rank === 1 ? 'text-lg font-extrabold sm:text-2xl' : 'text-base font-bold sm:text-lg'
                      }`}
                    >
                      <RollingNumber value={entry.points} /> <span className="text-xs font-medium text-ssf-muted">pts</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </UnitSection>
  );
}
