import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import type { PublicUnitMember } from '../../types';

export function UnitMembersPage() {
  const { slug } = useParams();
  const { unit, loading } = useUnit(slug);
  const [members, setMembers] = useState<PublicUnitMember[]>([]);

  useEffect(() => {
    if (!unit) return;
    api.getPublicUnitMembers(unit.id).then(setMembers);
  }, [unit]);

  if (loading || !unit) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-48 rounded-[16px] bg-[#F5F8F4]" />
      </div>
    );
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAE6] pb-6">
        <div>
          <h2 className="font-display text-[28px] font-extrabold text-[#14261B]">Unit Members</h2>
          <p className="mt-1 text-[15px] text-[#465F4C]">
            First names, levels, and badges only. Phone numbers and emails are always kept private.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6DFC8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#245330]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#356E3E]" />
          Privacy Protected
        </span>
      </div>

      <div className="divide-y divide-[#E5EAE6]">
        {members.map((m) => (
          <div key={m.user_id} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <p className="text-base font-bold text-[#14261B]">{m.first_name}</p>
              <LevelBadge level={m.level} />
            </div>
            {m.badges.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {m.badges.map((b) => (
                  <AchievementBadge key={b} name={b} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </UnitShell>
  );
}
