import { Award } from 'lucide-react';
import { getLevelBadgeClasses } from '../lib/levels';
import type { MemberLevel } from '../types';

export function LevelBadge({ level }: { level: MemberLevel }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getLevelBadgeClasses(
        level
      )}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {level}
    </span>
  );
}

export function AchievementBadge({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#B6C89F] bg-[#DCE5CD]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#245330]">
      <Award className="h-3 w-3 text-[#356E3E]" />
      {name}
    </span>
  );
}
