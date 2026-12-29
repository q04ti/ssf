import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Avatar } from '../../components/Avatar';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { SectionHero } from '../../components/PageHeader';
import { SectionHeroSkeleton, MemberCardsSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { EmptyState, ErrorNotice, UnitLoadError } from '../../components/StateViews';
import { NoMembers } from '../../components/Illustrations';
import { UnitSection } from '../../components/UnitLayout';
import { useOnRefresh } from '../../lib/refresh';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { useSwr } from '../../hooks/useSwr';
import type { PublicUnitMember } from '../../types';

const EMPTY_MEMBERS: PublicUnitMember[] = [];

export function UnitMembersPage() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const [attempt, setAttempt] = useState(0);
  useOnRefresh(() => setAttempt((n) => n + 1));

  const { data: memberData, error: dataError } = useSwr(
    unit ? `members:${unit.id}` : null,
    () => api.getPublicUnitMembers((unit as { id: string }).id),
    'Failed to load members',
    attempt,
  );
  const members = memberData ?? EMPTY_MEMBERS;

  if (error || (!loading && !unit)) {
    return <UnitLoadError message={error || 'Unit not found.'} onRetry={() => void reload()} />;
  }
  if (loading || !unit) {
    return (
      <UnitShellSkeleton>
        <SectionHeroSkeleton />
        <MemberCardsSkeleton />
      </UnitShellSkeleton>
    );
  }
  const ready = memberData !== undefined;

  return (
    <UnitSection>
      <SectionHero
        variant="daisy"
        title="Unit Members"
        subtitle="First names, levels, and badges only. Phone numbers and emails are always kept private."
        actions={
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-ssf-green ">
          <ShieldCheck className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
          Privacy Protected
        </span>
        }
      />

{dataError ? (
        <div className="mt-6">
          <ErrorNotice
            message={dataError}
            onRetry={() => {
              setAttempt((n) => n + 1);
            }}
          />
        </div>
      ) : !ready ? (
        <MemberCardsSkeleton />
      ) : members.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            illustration={<NoMembers />}
            title="No approved members yet"
            description="Students who request to join and are approved by the Unit Admin will appear here."
          />
        </div>
      ) : (
        <div className="ssf-stagger grid grid-cols-1 gap-3 sm:grid-cols-2">
          {members.map((m) => (
            <div key={m.user_id} className={`flex flex-col justify-between gap-2 sm:flex-row sm:items-center rounded-2xl border border-ssf-border bg-white p-4`}>
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={m.first_name} />
                <p className="min-w-0 break-words text-base font-bold text-ssf-ink">{m.first_name}</p>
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
    </UnitSection>
  );
}
