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
    return <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-slate-500">Loading certificate...</div>;
  }

  if (!unit || (level !== 'Silver' && level !== 'Gold')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold text-slate-900">Certificate Not Yet Unlocked</h2>
          <p className="mt-2 text-sm text-slate-600">
            Reach Silver (150+ points) or Gold (300+ points) in this unit to unlock your official downloadable
            certificate.
          </p>
          <Link to="/dashboard" className="mt-4 inline-block text-sm font-semibold text-emerald-700 hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="no-print mb-6 flex items-center justify-between">
        <Link to="/dashboard" className="text-sm font-semibold text-emerald-700 hover:underline">
          ← Back to Dashboard
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <Printer className="h-4 w-4" />
          Download / Print as PDF
        </button>
      </div>

      <div className="rounded-3xl border-8 border-double border-emerald-700 bg-white p-8 text-center shadow-lg sm:p-14">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white">
          <Award className="h-8 w-8" />
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.25em] text-emerald-700">
          SSF Unit Hub · Certificate of Achievement
        </p>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          {level} Member Award
        </h1>
        <p className="mt-6 text-sm text-slate-600">This certificate is proudly presented to</p>
        <p className="mt-2 text-2xl font-extrabold text-emerald-800 sm:text-3xl">{user?.full_name}</p>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          for active participation, community spirit, and earning <strong>{points} verified points</strong> in{' '}
          <strong>{unit.name}</strong> ({unit.district}
          {unit.division ? `, ${unit.division}` : ''}).
        </p>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row">
          <div>
            <p className="font-bold text-slate-800">{unit.name} Committee</p>
            <p>Verified Unit Record</p>
          </div>
          <div>
            <p className="font-bold text-slate-800">
              {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <p>Date Issued</p>
          </div>
        </div>
      </div>
    </div>
  );
}
