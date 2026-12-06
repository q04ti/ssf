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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#4A5D52]">Loading members...</div>;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Users className="h-5 w-5 text-[#1B6B4A]" />
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F3D2E]">Unit Members</h2>
            <p className="text-sm text-[#4A5D52]">
              First names, levels, and badges only. Phone numbers &amp; emails are always kept private.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCE8D5] px-3.5 py-1 text-xs font-semibold text-[#0F3D2E]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#1B6B4A]" />
          Privacy Protected
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <div key={m.user_id} className="rounded-[18px] border border-[#E3E7DF] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-base font-bold text-[#14261C]">{m.first_name}</p>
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
