import { Award, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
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
    return <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-[#4A5D52]">Loading certificate...</div>;
  }

  if (!unit || (level !== 'Silver' && level !== 'Gold')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-[20px] border border-[#E3E7DF] bg-white p-6">
          <h2 className="font-display text-xl font-bold text-[#0F3D2E]">Certificate Not Yet Unlocked</h2>
          <p className="mt-2 text-sm text-[#4A5D52]">
            Reach Silver (150+ points) or Gold (300+ points) in this unit to unlock your official downloadable
            certificate.
          </p>
          <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-[#1B6B4A] hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="no-print mb-6 flex items-center justify-between">
        <Link to="/dashboard" className="text-sm font-semibold text-[#1B6B4A] hover:underline">
          ← Back to Dashboard
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full bg-[#0F3D2E] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1B6B4A]"
        >
          <Printer className="h-4 w-4" />
          Download / Print as PDF
        </button>
      </div>

      <div className="rounded-[24px] border-8 border-double border-[#0F3D2E] bg-white p-8 text-center sm:p-14">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0F3D2E] text-[#F7F5EF]">
          <Award className="h-8 w-8" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.25em] text-[#1B6B4A]">
          SSF Unit Hub · Certificate of Achievement
        </p>
        <h1 className="font-display mt-3 text-3xl font-bold text-[#0F3D2E] sm:text-4xl">
          {level} Member Award
        </h1>
        <p className="mt-6 text-sm text-[#4A5D52]">This certificate is proudly presented to</p>
        <p className="font-display mt-2 text-2xl font-bold text-[#0F3D2E] sm:text-3xl">{user?.full_name}</p>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#4A5D52] sm:text-base">
          for active participation, community spirit, and earning <strong className="text-[#14261C]">{points} verified points</strong> in{' '}
          <strong className="text-[#14261C]">{unit.name}</strong> ({unit.district}
          {unit.division ? `, ${unit.division}` : ''}).
        </p>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-[#E3E7DF] pt-6 text-xs text-[#4A5D52] sm:flex-row">
          <div>
            <p className="font-bold text-[#14261C]">{unit.name} Committee</p>
            <p>Verified Unit Record</p>
          </div>
          <div>
            <p className="font-bold text-[#14261C]">
              {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p>Date Issued</p>
          </div>
        </div>
      </div>
    </div>
  );
}
