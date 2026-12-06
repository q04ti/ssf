import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { EmptyState, PageSkeleton } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';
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
    return <PageSkeleton rows={4} />;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7ECE8] pb-6">
        <div>
          <h2 className="font-display text-[26px] font-extrabold text-[#111A14]">Unit Members</h2>
          <p className="mt-1 text-[15px] text-[#4E5D53]">
            First names, levels, and badges only. Phone numbers and emails are always kept private.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE3DD] bg-[#F7F9F7] px-3.5 py-1.5 text-xs font-semibold text-[#1B4D3E]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#1B4D3E]" aria-hidden="true" />
          Privacy Protected
        </span>
      </div>

      {members.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No approved members yet"
            description="Students who request to join and are approved by the Unit Admin will appear here."
          />
        </div>
      ) : (
        <div className={ui.dividerList}>
          {members.map((m) => (
            <div key={m.user_id} className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <p className="text-base font-bold text-[#111A14]">{m.first_name}</p>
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
      )}
    </UnitShell>
  );
}
