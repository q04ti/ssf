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
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">Loading members...</div>;
  }

  return (
    <UnitShell unit={unit}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-emerald-600" />
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Unit Members</h2>
            <p className="text-sm text-slate-600">
              First names, levels, and badges only. Phone numbers &amp; emails are always kept private.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" />
          Privacy Protected
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <div key={m.user_id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="text-base font-bold text-slate-900">{m.first_name}</p>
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
