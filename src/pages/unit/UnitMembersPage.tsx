import { ShieldCheck, Users } from 'lucide-react';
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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#465F4C]">Loading members...</div>;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Users className="h-5 w-5 text-[#356E3E]" />
          <div>
            <h2 className="font-display text-2xl font-bold text-[#245330]">Unit Members</h2>
            <p className="text-sm text-[#465F4C]">
              First names, levels, and badges only. Phone numbers &amp; emails are always kept private.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCE5CD] px-3.5 py-1 text-xs font-semibold text-[#245330]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#356E3E]" />
          Privacy Protected
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <div key={m.user_id} className="rounded-[18px] border border-[#D6DFC8] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-base font-bold text-[#1B3B24]">{m.first_name}</p>
              <LevelBadge level={m.level} />
            </div>
            {m.badges.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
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
