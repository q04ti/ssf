import { ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Avatar } from '../../components/Avatar';
import { AchievementBadge, LevelBadge } from '../../components/LevelBadge';
import { SectionHero } from '../../components/PageHeader';
import { SectionHeroSkeleton, MemberCardsSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { EmptyState, ErrorNotice, UnitLoadError } from '../../components/StateViews';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import type { PublicUnitMember } from '../../types';

export function UnitMembersPage() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const [members, setMembers] = useState<PublicUnitMember[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  useEffect(() => {
    if (!unit) return;
    let cancelled = false;
    api.getPublicUnitMembers(unit.id).then((list) => {
      if (cancelled) return;
      setMembers(list);
      setDataError(null);
      setLoadedFor(unit.id);
    }).catch((err) => {
      if (!cancelled) setDataError(err instanceof Error ? err.message : 'Failed to load members');
    });
    return () => {
      cancelled = true;
    };
  }, [unit, attempt]);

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
  const ready = loadedFor === unit.id;

  return (
    <UnitShell unit={unit}>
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
              setDataError(null);
              setAttempt((n) => n + 1);
            }}
          />
        </div>
      ) : !ready ? (
        <MemberCardsSkeleton />
      ) : members.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Users}
            title="No approved members yet"
            description="Students who request to join and are approved by the Unit Admin will appear here."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
    </UnitShell>
  );
}
