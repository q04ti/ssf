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
    <span className="inline-flex items-center gap-1 rounded-full border border-[#C8D8BF] bg-[#DCE8D5]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#0F3D2E]">
      <Award className="h-3 w-3 text-[#1B6B4A]" />
      {name}
    </span>
  );
}
