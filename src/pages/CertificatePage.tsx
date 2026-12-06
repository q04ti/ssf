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
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="h-72 rounded-[20px] bg-[#F5F8F4]" />
      </div>
    );
  }

  if (!unit || (level !== 'Silver' && level !== 'Gold')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
          <h2 className="font-display text-xl font-bold text-[#14261B]">Certificate Not Yet Unlocked</h2>
          <p className="mt-2 text-sm text-[#465F4C]">
            Reach Silver (150 or more points) or Gold (300 or more points) in this unit to unlock your official
            downloadable certificate.
          </p>
          <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-[#356E3E] hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="no-print mb-6 flex items-center justify-between">
        <Link to="/dashboard" className="text-sm font-semibold text-[#356E3E] hover:underline">
          Back to Dashboard
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
        >
          <Printer className="h-4 w-4" />
          Download / Print as PDF
        </button>
      </div>

      <div className="rounded-[20px] border-8 border-double border-[#245330] bg-white p-8 text-center shadow-[0_16px_40px_rgba(20,40,25,0.12)] sm:p-14">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[14px] bg-[#245330] text-white">
          <Award className="h-8 w-8" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#356E3E]">
          SSF Unit Hub, Certificate of Achievement
        </p>
        <h1 className="font-display mt-3 text-3xl font-extrabold text-[#14261B] sm:text-4xl">
          {level} Member Award
        </h1>
        <p className="mt-6 text-sm text-[#465F4C]">This certificate is proudly presented to</p>
        <p className="font-display mt-2 text-2xl font-extrabold text-[#245330] sm:text-3xl">{user?.full_name}</p>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#465F4C] sm:text-base">
          for active participation, community spirit, and earning{' '}
          <strong className="text-[#14261B]">{points} verified points</strong> in{' '}
          <strong className="text-[#14261B]">{unit.name}</strong> ({unit.district}
          {unit.division ? `, ${unit.division}` : ''}).
        </p>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-[#E5EAE6] pt-6 text-xs text-[#465F4C] sm:flex-row">
          <div>
            <p className="font-bold text-[#14261B]">{unit.name} Committee</p>
            <p>Verified Unit Record</p>
          </div>
          <div>
            <p className="font-bold text-[#14261B]">
              {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p>Date Issued</p>
          </div>
        </div>
      </div>
    </div>
  );
}
