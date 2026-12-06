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
    <span className="inline-flex items-center rounded-full border border-[#DCE3DD] bg-[#F7F9F7] px-2.5 py-0.5 text-[11px] font-medium text-[#111A14]">
      {name}
    </span>
  );
}
