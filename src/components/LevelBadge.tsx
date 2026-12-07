import { Flame } from 'lucide-react';
import { getLevelBadgeClasses } from '../lib/levels';
import type { MemberLevel } from '../types';

export function LevelBadge({ level }: { level: MemberLevel }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getLevelBadgeClasses(
        level
      )}`}
    >
      {level}
    </span>
  );
}

export function AchievementBadge({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-ssf-border bg-ssf-subtle px-2.5 py-0.5 text-[11px] font-medium text-ssf-ink">
      {name}
    </span>
  );
}

export function StreakBadge({ weeks, className = '' }: { weeks: number; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-semibold tabular-nums ${className}`}
      title="Consecutive weeks with activity"
    >
      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
      {weeks} week streak
    </span>
  );
}
