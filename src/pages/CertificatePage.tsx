import { Award, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageSkeleton } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { ui } from '../lib/ui';
import type { MemberLevel, Unit } from '../types';

export function CertificatePage() {
  const { unitSlug } = useParams();
  const { user } = useAuth();
  const [unit, setUnit] = useState<Unit | null>(null);
  const [points, setPoints] = useState(0);
  const [level, setLevel] = useState<MemberLevel>('New Member');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const dash = await api.getMyDashboardData();
        const match = dash.memberships.find((m) => (m.unit as Unit).slug === unitSlug);
        if (match) {
          setUnit(match.unit as Unit);
          setPoints((match as { total_points?: number }).total_points ?? 0);
          setLevel(((match as { level?: MemberLevel }).level as MemberLevel) || 'New Member');
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [unitSlug]);

  if (loading) {
    return <PageSkeleton rows={2} />;
  }

  if (!unit || (level !== 'Silver' && level !== 'Gold')) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className={`${ui.panel} p-6`}>
          <h1 className="font-display text-xl font-bold text-[#111A14]">Certificate Not Yet Unlocked</h1>
          <p className="mt-2 text-sm text-[#4E5D53]">
            Reach Silver (150 or more points) or Gold (300 or more points) in this unit to unlock your official
            downloadable certificate.
          </p>
          <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-[#1B4D3E] hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <div className="no-print mb-6 flex items-center justify-between">
        <Link to="/dashboard" className="text-sm font-semibold text-[#1B4D3E] hover:underline">
          Back to Dashboard
        </Link>
        <button type="button" onClick={() => window.print()} className={ui.btnPrimary}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Download / Print as PDF
        </button>
      </div>

      <div className="rounded-[16px] border-8 border-double border-[#1B4D3E] bg-white p-8 text-center sm:p-14">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[12px] bg-[#1B4D3E] text-white">
          <Award className="h-8 w-8" aria-hidden="true" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#1B4D3E]">
          SSF Unit Hub, Certificate of Achievement
        </p>
        <h1 className="font-display mt-3 text-3xl font-extrabold text-[#111A14] sm:text-4xl">
          {level} Member Award
        </h1>
        <p className="mt-6 text-sm text-[#4E5D53]">This certificate is proudly presented to</p>
        <p className="font-display mt-2 break-words text-2xl font-extrabold text-[#1B4D3E] sm:text-3xl">
          {user?.full_name}
        </p>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#4E5D53] sm:text-base">
          for active participation, community spirit, and earning{' '}
          <strong className="text-[#111A14]">{points} verified points</strong> in{' '}
          <strong className="text-[#111A14]">{unit.name}</strong> ({unit.district}
          {unit.division ? `, ${unit.division}` : ''}).
        </p>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-[#E7ECE8] pt-6 text-xs text-[#4E5D53] sm:flex-row">
          <div>
            <p className="font-bold text-[#111A14]">{unit.name} Committee</p>
            <p>Verified Unit Record</p>
          </div>
          <div>
            <p className="font-bold text-[#111A14]">
              {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p>Date Issued</p>
          </div>
        </div>
      </div>
    </main>
  );
}
