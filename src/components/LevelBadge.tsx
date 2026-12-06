import { Award, Star } from 'lucide-react';
import { getLevelBadgeClasses } from '../lib/levels';
import type { MemberLevel } from '../types';

export function LevelBadge({ level }: { level: MemberLevel }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getLevelBadgeClasses(
        level
      )}`}
    >
      <Star className="h-3 w-3" />
      {level}
    </span>
  );
}

export function AchievementBadge({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
      <Award className="h-3 w-3 text-emerald-600" />
      {name}
    </span>
  );
}
