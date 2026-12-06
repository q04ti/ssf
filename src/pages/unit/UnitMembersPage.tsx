import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { SectionHero } from '../../components/PageHeader';
import { EmptyState, PageSkeleton } from '../../components/StateViews';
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
    return <PageSkeleton rows={4} />;
  }

  return (
    <UnitShell unit={unit}>
      <SectionHero
        variant="daisy"
        title="Unit Members"
        subtitle="First names, levels, and badges only. Phone numbers and emails are always kept private."
        actions={
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFCF6]/90 px-3.5 py-1.5 text-xs font-semibold text-ssf-green shadow-md">
          <ShieldCheck className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
          Privacy Protected
        </span>
        }
      />

      {members.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No approved members yet"
            description="Students who request to join and are approved by the Unit Admin will appear here."
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {members.map((m, idx) => (
            <div key={m.user_id} className={`flex flex-col justify-between gap-2 sm:flex-row sm:items-center ${["bg-[#E3EDDD]","bg-[#FBE3D0]","bg-[#FBEBC0]","bg-[#F9DDDA]"][idx % 4]} rounded-[20px] p-4`}>
              <div className="flex items-center gap-3">
                <p className="text-base font-bold text-ssf-ink">{m.first_name}</p>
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
